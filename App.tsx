
import React, { useState } from 'react';
import { AppTab } from './types';
import Layout from './components/Layout';
import DetailPlanner from './components/DetailPlanner';
import ThumbnailGenerator from './components/ThumbnailGenerator';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.DETAIL);

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        {activeTab === AppTab.DETAIL ? (
          <DetailPlanner />
        ) : (
          <ThumbnailGenerator />
        )}
      </div>
    </Layout>
  );
};

export default App;
