import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import CompaniesTab from '@/components/CompaniesTab';
import ContactsTab from '@/components/ContactsTab';
import DealsTab from '@/components/DealsTab';
import { Button } from '@/components/ui/button';

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('companies');

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-semibold mb-2">Loading...</h1>
          <p className="text-muted-foreground">Please wait while we load your CRM</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold mb-4">Welcome to CRM</h1>
          <p className="text-xl text-muted-foreground mb-6">Manage your customers, contacts, and deals efficiently</p>
          <Button onClick={() => navigate('/auth')}>
            Get Started
          </Button>
        </div>
      </div>
    );
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'companies':
        return <CompaniesTab />;
      case 'contacts':
        return <ContactsTab />;
      case 'deals':
        return <DealsTab />;
      default:
        return <CompaniesTab />;
    }
  };

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {renderTabContent()}
    </Layout>
  );
};

export default Index;
