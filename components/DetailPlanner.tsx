
import React, { useState, useRef } from 'react';
import { ProductInfo, PageLength, DetailImageSegment, TextPosition, TextAlign, TextStyle } from '../types';
import { Card, Button, Input, TextArea, StepIndicator } from './Common';
import { GeminiService } from '../services/geminiService';

const gemini = new GeminiService();

const DetailPlanner: React.FC = () => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [info, setInfo] = useState<ProductInfo>({
    name: '',
    category: '패션',
    price: '',
    promotion: '',
    features: '',
    targetGender: ['전체'],
    targetAge: ['20대', '30대'],
    referenceImages: [],
    length: PageLength.AUTO
  });
  const [segments, setSegments] = useState<DetailImageSegment[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newImages: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        newImages.push(base64);
      }
      setInfo(prev => ({ 
        ...prev, 
        referenceImages: [...prev.referenceImages, ...newImages].slice(0, 10)
      }));
    }
  };

  const removeImage = (index: number) => {
    setInfo(prev => ({
      ...prev,
      referenceImages: prev.referenceImages.filter((_, i) => i !== index)
    }));
  };

  const suggestUSP = async () => {
    if (!info.name) return alert('상품명을 입력해주세요.');
    setLoading(true);
    try {
      const features = await gemini.suggestFeatures(info.name, info.category);
      setInfo(prev => ({ ...prev, features }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePlan = async () => {
    if (!info.name || info.referenceImages.length === 0) return alert('상품 정보와 최소 1장 이상의 사진을 등록해주세요.');
    setLoading(true);
    try {
      const result = await gemini.planDetailPage(info);
      setSegments(result);
      setStep(2);
    } catch (err) {
      console.error(err);
      alert('기획안 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const generateSingleImage = async (index: number) => {
    const seg = segments[index];
    setSegments(prev => prev.map((s, idx) => idx === index ? { ...s, isGenerating: true } : s));
    try {
      const imageUrl = await gemini.generateImage(seg.visualPrompt, info.referenceImages);
      setSegments(prev => prev.map((s, idx) => idx === index ? { ...s, imageUrl, isGenerating: false } : s));
    } catch (e) {
      console.error(e);
      setSegments(prev => prev.map((s, idx) => idx === index ? { ...s, isGenerating: false } : s));
    }
  };

  const deleteSection = (index: number) => {
    if (segments.length <= 1) return alert('최소 1개의 섹션은 유지해야 합니다.');
    if (confirm('이 섹션을 삭제하시겠습니까?')) {
      setSegments(prev => prev.filter((_, i) => i !== index));
    }
  };

  const addSection = () => {
    const newSeg: DetailImageSegment = {
      id: Math.random().toString(36).substr(2, 9),
      title: '새 섹션',
      logicalSections: ['추가'],
      keyMessage: '새로운 메시지를 입력하세요',
      visualPrompt: 'A professional product shot',
      textPosition: 'middle',
      textAlign: 'center',
      textStyle: 'plain'
    };
    setSegments(prev => [...prev, newSeg]);
  };

  const generateAllImages = async () => {
    setLoading(true);
    const total = segments.length;
    setProgress({ current: 0, total });
    const updatedSegments = [...segments];
    
    try {
      for (let i = 0; i < updatedSegments.length; i++) {
        const seg = updatedSegments[i];
        if (seg.imageUrl) {
          setProgress(prev => ({ ...prev, current: i + 1 }));
          continue;
        }
        
        setSegments(prev => prev.map((s, idx) => idx === i ? { ...s, isGenerating: true } : s));
        try {
          const imageUrl = await gemini.generateImage(seg.visualPrompt, info.referenceImages);
          updatedSegments[i] = { ...seg, imageUrl, isGenerating: false };
          setSegments([...updatedSegments]);
        } catch (e) {
          console.error(`Error generating image ${i}:`, e);
          updatedSegments[i] = { ...seg, isGenerating: false };
          setSegments([...updatedSegments]);
        }
        setProgress(prev => ({ ...prev, current: i + 1 }));
      }
      setStep(3);
    } catch (err: any) {
      console.error(err);
      alert("상세페이지 이미지 생성 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const downloadMergedImage = async (index: number) => {
    const seg = segments[index];
    if (!seg.imageUrl) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = seg.imageUrl;

    await new Promise((resolve) => {
      img.onload = resolve;
    });

    canvas.width = 1080;
    canvas.height = 1920;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const padding = 60;
    const fontSize = 72;
    ctx.font = `bold ${fontSize}px 'Pretendard', sans-serif`;
    ctx.textAlign = seg.textAlign;
    
    const lines = wrapText(ctx, seg.keyMessage, canvas.width - padding * 4);
    const textHeight = lines.length * (fontSize * 1.2);
    
    let startX = canvas.width / 2;
    if (seg.textAlign === 'left') startX = padding * 2;
    if (seg.textAlign === 'right') startX = canvas.width - padding * 2;

    let startY = 200;
    if (seg.textPosition === 'middle') startY = (canvas.height - textHeight) / 2;
    if (seg.textPosition === 'bottom') startY = canvas.height - textHeight - 200;

    if (seg.textStyle === 'bubble') {
      const bubblePadding = 40;
      const bubbleWidth = Math.min(canvas.width - padding * 2, ctx.measureText(lines[0]).width + bubblePadding * 2);
      let bubbleX = (canvas.width - bubbleWidth) / 2;
      if (seg.textAlign === 'left') bubbleX = padding;
      if (seg.textAlign === 'right') bubbleX = canvas.width - bubbleWidth - padding;
      
      const bubbleY = startY - bubblePadding;
      const bubbleH = textHeight + bubblePadding * 2;
      
      drawRoundedRect(ctx, bubbleX, bubbleY, bubbleWidth, bubbleH, 30, "white");
      ctx.fillStyle = "#333";
    } else {
      const gradient = ctx.createLinearGradient(0, startY - 100, 0, startY + textHeight + 100);
      gradient.addColorStop(0, "rgba(0,0,0,0.5)");
      gradient.addColorStop(0.5, "rgba(0,0,0,0.3)");
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, startY - 100, canvas.width, textHeight + 200);
      ctx.fillStyle = "white";
    }

    lines.forEach((line, i) => {
      ctx.fillText(line, startX, startY + (i + 1) * (fontSize * 1.2));
    });

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `detail_${index + 1}_merged.png`;
    link.click();
  };

  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
    const words = text.split(' ');
    const lines = [];
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      const width = ctx.measureText(currentLine + " " + word).width;
      if (width < maxWidth) {
        currentLine += " " + word;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    lines.push(currentLine);
    return lines;
  };

  const drawRoundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.shadowBlur = 20;
    ctx.shadowColor = "rgba(0,0,0,0.2)";
    ctx.fill();
    ctx.shadowBlur = 0;
  };

  const downloadAll = async () => {
    for (let i = 0; i < segments.length; i++) {
      await downloadMergedImage(i);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <canvas ref={canvasRef} className="hidden" />
      <StepIndicator 
        currentStep={step} 
        steps={['정보 입력', '전략 기획', '편집 및 생성']} 
      />

      {step === 1 && (
        <div className="space-y-6">
          <Card>
            <h3 className="text-lg font-bold mb-4 flex items-center space-x-2">
              <span className="bg-blue-600 text-white w-6 h-6 rounded-md flex items-center justify-center text-xs">1</span>
              <span>기본 상품 정보</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="상품명" placeholder="예: 시원한 린넨 셔츠" value={info.name} onChange={v => setInfo({...info, name: v})} />
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">카테고리</label>
                <select 
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50"
                  value={info.category}
                  onChange={e => setInfo({...info, category: e.target.value})}
                >
                  <option>패션</option>
                  <option>식품</option>
                  <option>뷰티</option>
                  <option>생활가전</option>
                  <option>기타</option>
                </select>
              </div>
              <Input label="가격 (옵션)" placeholder="29,900원" value={info.price} onChange={v => setInfo({...info, price: v})} />
              <Input label="프로모션 (옵션)" placeholder="무료배송, 1+1 이벤트 등" value={info.promotion} onChange={v => setInfo({...info, promotion: v})} />
            </div>
            <div className="mt-4">
              <TextArea 
                label="핵심 특징 (USP)" 
                placeholder="제품의 장점을 적어주세요. 없으면 자동 추천을 눌러보세요." 
                value={info.features} 
                onChange={v => setInfo({...info, features: v})} 
              />
              <Button variant="ghost" className="mt-2 text-blue-600 text-sm" onClick={suggestUSP} disabled={loading}>
                {loading ? '추천 중...' : '✨ AI 자동 특징 추천'}
              </Button>
            </div>
          </Card>

          <Card>
            <h3 className="text-lg font-bold mb-4 flex items-center space-x-2">
              <span className="bg-blue-600 text-white w-6 h-6 rounded-md flex items-center justify-center text-xs">2</span>
              <span>제품 사진 업로드 (최대 10장)</span>
            </h3>
            <div className="space-y-4">
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-blue-400 transition-colors bg-slate-50">
                <input type="file" id="prodImg" className="hidden" accept="image/*" multiple onChange={handleImagesUpload} />
                <label htmlFor="prodImg" className="cursor-pointer block">
                  <div className="space-y-2">
                    <svg className="mx-auto h-12 w-12 text-slate-300" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                      <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <p className="text-slate-500 font-medium">여러 장의 사진을 선택하거나 드래그하세요</p>
                    <p className="text-slate-400 text-xs">AI가 사진을 분석하여 배경을 합성합니다.</p>
                  </div>
                </label>
              </div>

              {info.referenceImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                  {info.referenceImages.map((img, idx) => (
                    <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-white">
                      <img src={img} className="w-full h-full object-cover" alt={`Ref ${idx}`} />
                      <button 
                        onClick={() => removeImage(idx)}
                        className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          <Card>
            <h3 className="text-lg font-bold mb-4 flex items-center space-x-2">
              <span className="bg-blue-600 text-white w-6 h-6 rounded-md flex items-center justify-center text-xs">3</span>
              <span>상세페이지 구성</span>
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Auto (추천)', val: PageLength.AUTO, desc: 'AI 판단' },
                { label: '5장 (Short)', val: PageLength.SHORT, desc: '저관여 제품' },
                { label: '7장 (Standard)', val: PageLength.STANDARD, desc: '일반 제품' },
                { label: '9장 (Long)', val: PageLength.LONG, desc: '고관여 제품' }
              ].map(opt => (
                <button
                  key={opt.val}
                  onClick={() => setInfo({...info, length: opt.val})}
                  className={`p-4 rounded-2xl border-2 text-left transition-all ${
                    info.length === opt.val 
                      ? 'border-blue-600 bg-blue-50 ring-4 ring-blue-50' 
                      : 'border-slate-100 bg-white hover:border-slate-200'
                  }`}
                >
                  <p className="font-bold text-slate-900">{opt.label}</p>
                  <p className="text-xs text-slate-500 mt-1">{opt.desc}</p>
                </button>
              ))}
            </div>
          </Card>

          <Button className="w-full h-14 text-lg" onClick={handlePlan} disabled={loading}>
            {loading ? '전략 기획 중...' : '다음 단계로 가기'}
          </Button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">AI 전략 기획안</h2>
              <p className="text-slate-500">기획안을 확인하고 비주얼 스타일을 조정하세요.</p>
            </div>
            <Button variant="outline" onClick={() => setStep(1)}>뒤로</Button>
          </div>

          <div className="space-y-4">
            {segments.map((seg, idx) => (
              <Card key={seg.id} className="relative group">
                <div className="flex items-start justify-between">
                  <div className="space-y-3 flex-1 mr-4">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold px-2 py-1 bg-slate-100 text-slate-600 rounded">섹션 {idx + 1}</span>
                    </div>
                    <Input 
                      label="기획 내용 (핵심 카피)" 
                      value={seg.keyMessage} 
                      onChange={v => {
                        const newSegs = [...segments];
                        newSegs[idx].keyMessage = v;
                        setSegments(newSegs);
                      }} 
                    />
                    <TextArea 
                      label="이미지 생성 가이드" 
                      value={seg.visualPrompt} 
                      onChange={v => {
                        const newSegs = [...segments];
                        newSegs[idx].visualPrompt = v;
                        setSegments(newSegs);
                      }} 
                    />
                  </div>
                  <button onClick={() => deleteSection(idx)} className="text-slate-300 hover:text-red-500 transition-colors">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </Card>
            ))}
            <Button variant="outline" className="w-full border-dashed" onClick={addSection}>+ 섹션 추가</Button>
          </div>

          <div className="space-y-4">
            <Button className="w-full h-14 text-lg" onClick={generateAllImages} disabled={loading}>
              {loading ? `상세페이지 생성 중 (${progress.current} / ${progress.total})` : '상세페이지 이미지 생성하기'}
            </Button>
            {loading && progress.total > 0 && (
              <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                <div className="bg-blue-600 h-full transition-all duration-500" style={{ width: `${(progress.current / progress.total) * 100}%` }} />
              </div>
            )}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-12 pb-20">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sticky top-16 bg-slate-50 py-4 z-40 border-b border-slate-200">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">최종 편집 및 다운로드</h2>
              <p className="text-sm text-slate-500">각 섹션의 이미지를 확인하고 문구를 수정하세요. 다운로드 시 텍스트가 자동 병합됩니다.</p>
            </div>
            <div className="flex space-x-2 w-full md:w-auto">
              <Button variant="outline" onClick={() => setStep(2)}>기획 수정</Button>
              <Button onClick={downloadAll}>전체 병합 다운로드</Button>
            </div>
          </div>

          <div className="space-y-12">
            {segments.map((seg, i) => (
              <div key={seg.id} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Image Section */}
                <div className="lg:col-span-5 flex flex-col items-center">
                  <div className="relative aspect-[9/16] w-full max-w-sm bg-slate-100 rounded-3xl overflow-hidden shadow-xl border border-slate-200 group">
                    {seg.imageUrl ? (
                      <>
                        <img src={seg.imageUrl} alt={seg.title} className="w-full h-full object-cover" />
                        
                        {/* Interactive Dynamic Text Overlay for Instant Preview */}
                        <div className={`absolute inset-0 p-6 flex flex-col pointer-events-none
                          ${seg.textPosition === 'top' ? 'justify-start pt-12' : ''}
                          ${seg.textPosition === 'middle' ? 'justify-center' : ''}
                          ${seg.textPosition === 'bottom' ? 'justify-end pb-12' : ''}
                          ${seg.textAlign === 'left' ? 'items-start' : ''}
                          ${seg.textAlign === 'center' ? 'items-center text-center' : ''}
                          ${seg.textAlign === 'right' ? 'items-end text-right' : ''}
                        `}>
                          <div className={`max-w-full leading-tight
                            ${seg.textStyle === 'bubble' ? 'bg-white text-slate-900 p-4 rounded-2xl shadow-xl' : 'text-white'}
                          `} style={seg.textStyle === 'plain' ? { textShadow: '0 2px 10px rgba(0,0,0,0.9)' } : {}}>
                            <span className="font-bold text-lg md:text-xl whitespace-pre-line">{seg.keyMessage}</span>
                          </div>
                        </div>

                        <div className="absolute top-4 right-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => generateSingleImage(i)} className="bg-white/90 p-2 rounded-lg shadow-lg hover:bg-white text-slate-700" title="이미지 다시 생성">
                             <svg className={`w-5 h-5 ${seg.isGenerating ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" strokeWidth={2}/></svg>
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className={`w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin`} />
                      </div>
                    )}
                  </div>
                </div>

                {/* Controls Section */}
                <div className="lg:col-span-7 space-y-4">
                  <Card className="border-blue-100">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="font-bold text-slate-900">섹션 {i + 1} 설정</h4>
                      <div className="flex space-x-2">
                        <button onClick={() => deleteSection(i)} className="text-slate-400 hover:text-red-500" title="섹션 삭제">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <TextArea 
                        label="이미지 위 문구 수정" 
                        value={seg.keyMessage} 
                        onChange={v => {
                          const ns = [...segments];
                          ns[i].keyMessage = v;
                          setSegments(ns);
                        }} 
                      />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase">텍스트 수직 위치</label>
                          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                            {(['top', 'middle', 'bottom'] as TextPosition[]).map(pos => (
                              <button
                                key={pos}
                                onClick={() => {
                                  const ns = [...segments];
                                  ns[i].textPosition = pos;
                                  setSegments(ns);
                                }}
                                className={`py-2 text-xs font-bold rounded-lg ${seg.textPosition === pos ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                {pos === 'top' ? '상단' : pos === 'middle' ? '중앙' : '하단'}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase">텍스트 가로 정렬</label>
                          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                            {(['left', 'center', 'right'] as TextAlign[]).map(aln => (
                              <button
                                key={aln}
                                onClick={() => {
                                  const ns = [...segments];
                                  ns[i].textAlign = aln;
                                  setSegments(ns);
                                }}
                                className={`py-2 text-xs font-bold rounded-lg ${seg.textAlign === aln ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                {/* Fixed comparison error by using 'center' instead of '가운데' */}
                                {aln === 'left' ? '왼쪽' : aln === 'center' ? '가운데' : '오른쪽'}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500 uppercase">배경 스타일</label>
                        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
                          {(['plain', 'bubble'] as TextStyle[]).map(sty => (
                            <button
                              key={sty}
                              onClick={() => {
                                const ns = [...segments];
                                ns[i].textStyle = sty;
                                setSegments(ns);
                              }}
                              className={`py-2 text-xs font-bold rounded-lg ${seg.textStyle === sty ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                              {sty === 'plain' ? '기본 (글자 그림자)' : '말풍선 박스'}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2">
                        <Button variant="secondary" className="w-full text-sm" onClick={() => downloadMergedImage(i)}>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                          <span>이 섹션만 병합 다운로드</span>
                        </Button>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center space-y-6 bg-blue-50 p-8 rounded-3xl border border-blue-100">
             <div className="text-center">
               <h3 className="text-xl font-bold text-blue-900">모든 작업이 완료되었나요?</h3>
               <p className="text-blue-600">전체 상세페이지 이미지를 한 번에 다운로드할 수 있습니다.</p>
             </div>
             <Button className="h-16 px-12 text-xl" onClick={downloadAll}>
               ✨ 전체 상세페이지 내려받기
             </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DetailPlanner;
