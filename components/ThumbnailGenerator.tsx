
import React, { useState } from 'react';
import { Card, Button, Input, TextArea } from './Common';
import { GeminiService } from '../services/geminiService';
import { ThumbnailOptions } from '../types';

const gemini = new GeminiService();

// Component to generate product thumbnails using AI
const ThumbnailGenerator: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<ThumbnailOptions>({
    productName: '',
    features: '',
    style: 'clean',
    includeModel: false,
    referenceImages: []
  });
  const [resultImage, setResultImage] = useState<string | null>(null);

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
      setOptions(prev => ({ 
        ...prev, 
        referenceImages: [...prev.referenceImages, ...newImages].slice(0, 5)
      }));
    }
  };

  const removeImage = (index: number) => {
    setOptions(prev => ({
      ...prev,
      referenceImages: prev.referenceImages.filter((_, i) => i !== index)
    }));
  };

  const handleGenerate = async () => {
    if (!options.productName) return alert('상품명을 입력해주세요.');
    setLoading(true);
    try {
      const prompt = `Square ecommerce thumbnail for ${options.productName}. Style: ${options.style}. 
      Features: ${options.features}. ${options.includeModel ? 'Include a professional hand or human model interacting with the product.' : 'Product only, no human parts.'}
      Clean background, high contrast, commercial photography.`;

      const img = await gemini.generateImage(prompt, options.referenceImages, true);
      setResultImage(img);
    } catch (err: any) {
      console.error(err);
      alert('썸네일 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      <div className="space-y-6">
        <Card>
          <h3 className="text-lg font-bold mb-4">썸네일 설정</h3>
          <div className="space-y-4">
            <Input 
              label="상품명" 
              placeholder="예: 프리미엄 수제 가죽 지갑" 
              value={options.productName} 
              onChange={v => setOptions({...options, productName: v})} 
            />
            <TextArea 
              label="강조할 특징" 
              placeholder="심플함, 명품 감성, 최고급 가죽 소재" 
              value={options.features} 
              onChange={v => setOptions({...options, features: v})} 
            />
            
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">스타일</label>
              <div className="grid grid-cols-3 gap-2">
                {(['clean', 'lifestyle', 'creative'] as const).map(s => (
                  <button
                    key={s}
                    onClick={() => setOptions({...options, style: s})}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                      options.style === s 
                        ? 'border-blue-600 bg-blue-50 text-blue-700' 
                        : 'border-slate-100 text-slate-500 hover:border-slate-200'
                    }`}
                  >
                    {s === 'clean' ? '깔끔한' : s === 'lifestyle' ? '일상적인' : '창의적인'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
              <span className="text-sm font-semibold text-slate-700">모델(인물) 포함</span>
              <button 
                onClick={() => setOptions({...options, includeModel: !options.includeModel})}
                className={`w-12 h-6 rounded-full transition-colors relative ${options.includeModel ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${options.includeModel ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">참조 이미지 (최대 5장)</label>
              <input type="file" multiple onChange={handleImagesUpload} className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
              
              {options.referenceImages.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {options.referenceImages.map((img, idx) => (
                    <div key={idx} className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200">
                      <img src={img} className="w-full h-full object-cover" alt="Ref" />
                      <button 
                        onClick={() => removeImage(idx)}
                        className="absolute top-0 right-0 bg-red-500 text-white rounded-full leading-none p-0.5"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>

        <Button className="w-full h-14" onClick={handleGenerate} disabled={loading}>
          {loading ? '생성 중...' : '썸네일 생성하기'}
        </Button>
      </div>

      <div className="space-y-4 sticky top-24">
        <h3 className="text-lg font-bold text-slate-900">미리보기</h3>
        <div className="aspect-square w-full max-w-md mx-auto bg-white rounded-3xl border-8 border-slate-200 shadow-inner flex items-center justify-center overflow-hidden">
          {resultImage ? (
            <img src={resultImage} className="w-full h-full object-cover" alt="Result" />
          ) : (
            <div className="text-center p-8 space-y-3">
              <div className="w-16 h-16 bg-slate-50 rounded-2xl mx-auto flex items-center justify-center">
                <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-slate-400 text-sm font-medium">설정 후 생성을 클릭하면<br/>여기에 썸네일이 표시됩니다.</p>
            </div>
          )}
        </div>
        {resultImage && (
          <div className="flex justify-center">
            <Button variant="outline" onClick={() => {
              const link = document.createElement('a');
              link.href = resultImage;
              link.download = 'thumbnail.png';
              link.click();
            }}>다운로드</Button>
          </div>
        )}
      </div>
    </div>
  );
};

// Fix for default export error
export default ThumbnailGenerator;
