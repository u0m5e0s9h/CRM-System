import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2, DollarSign } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface Deal {
  id: string;
  company_id: string | null;
  contact_id: string | null;
  title: string;
  value: number | null;
  status: string;
  expected_close_date: string | null;
  notes: string | null;
  companies?: {
    name: string;
  };
  contacts?: {
    first_name: string;
    last_name: string;
  };
}

interface Company {
  id: string;
  name: string;
}

interface Contact {
  id: string;
  first_name: string;
  last_name: string;
  company_id: string | null;
}

const DEAL_STATUSES = [
  { value: 'prospect', label: 'Prospect', color: 'bg-gray-500' },
  { value: 'qualified', label: 'Qualified', color: 'bg-blue-500' },
  { value: 'proposal', label: 'Proposal', color: 'bg-yellow-500' },
  { value: 'negotiation', label: 'Negotiation', color: 'bg-orange-500' },
  { value: 'closed_won', label: 'Closed Won', color: 'bg-green-500' },
  { value: 'closed_lost', label: 'Closed Lost', color: 'bg-red-500' },
];

const DealsTab = () => {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    value: '',
    status: 'prospect',
    company_id: '',
    contact_id: '',
    expected_close_date: '',
    notes: '',
  });

  useEffect(() => {
    fetchDeals();
    fetchCompanies();
    fetchContacts();
  }, []);

  useEffect(() => {
    if (formData.company_id) {
      setFilteredContacts(contacts.filter(contact => contact.company_id === formData.company_id));
    } else {
      setFilteredContacts(contacts);
    }
    // Reset contact selection when company changes
    if (formData.contact_id && formData.company_id) {
      const contactStillValid = contacts.some(
        contact => contact.id === formData.contact_id && contact.company_id === formData.company_id
      );
      if (!contactStillValid) {
        setFormData(prev => ({ ...prev, contact_id: '' }));
      }
    }
  }, [formData.company_id, contacts]);

  const fetchDeals = async () => {
    const { data, error } = await supabase
      .from('deals')
      .select(`
        *,
        companies (
          name
        ),
        contacts (
          first_name,
          last_name
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to fetch deals",
        variant: "destructive",
      });
    } else {
      setDeals(data || []);
    }
    setLoading(false);
  };

  const fetchCompanies = async () => {
    const { data, error } = await supabase
      .from('companies')
      .select('id, name')
      .order('name');

    if (!error) {
      setCompanies(data || []);
    }
  };

  const fetchContacts = async () => {
    const { data, error } = await supabase
      .from('contacts')
      .select('id, first_name, last_name, company_id')
      .order('first_name');

    if (!error) {
      setContacts(data || []);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      value: '',
      status: 'prospect',
      company_id: '',
      contact_id: '',
      expected_close_date: '',
      notes: '',
    });
    setEditingDeal(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const submitData = {
      title: formData.title,
      value: formData.value ? parseFloat(formData.value) : null,
      status: formData.status as 'prospect' | 'qualified' | 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost',
      company_id: formData.company_id === 'no-company' ? null : formData.company_id || null,
      contact_id: formData.contact_id === 'no-contact' ? null : formData.contact_id || null,
      expected_close_date: formData.expected_close_date || null,
      notes: formData.notes || null,
    };

    if (editingDeal) {
      const { error } = await supabase
        .from('deals')
        .update(submitData)
        .eq('id', editingDeal.id);

      if (error) {
        toast({
          title: "Error",
          description: "Failed to update deal",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: "Deal updated successfully",
        });
        fetchDeals();
        setIsDialogOpen(false);
        resetForm();
      }
    } else {
      const { error } = await supabase
        .from('deals')
        .insert(submitData);

      if (error) {
        toast({
          title: "Error",
          description: "Failed to create deal",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: "Deal created successfully",
        });
        fetchDeals();
        setIsDialogOpen(false);
        resetForm();
      }
    }
  };

  const handleEdit = (deal: Deal) => {
    setEditingDeal(deal);
    setFormData({
      title: deal.title,
      value: deal.value ? deal.value.toString() : '',
      status: deal.status,
      company_id: deal.company_id || '',
      contact_id: deal.contact_id || '',
      expected_close_date: deal.expected_close_date || '',
      notes: deal.notes || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this deal?')) {
      const { error } = await supabase
        .from('deals')
        .delete()
        .eq('id', id);

      if (error) {
        toast({
          title: "Error",
          description: "Failed to delete deal",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: "Deal deleted successfully",
        });
        fetchDeals();
      }
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = DEAL_STATUSES.find(s => s.value === status);
    return (
      <Badge variant="secondary" className={`text-white ${statusConfig?.color || 'bg-gray-500'}`}>
        {statusConfig?.label || status}
      </Badge>
    );
  };

  const formatCurrency = (value: number | null) => {
    if (!value) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  if (loading) {
    return <div>Loading deals...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Deals</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Add Deal
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingDeal ? 'Edit Deal' : 'Add New Deal'}</DialogTitle>
              <DialogDescription>
                {editingDeal ? 'Update deal information' : 'Create a new deal record'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Deal Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="value">Value</Label>
                  <Input
                    id="value"
                    type="number"
                    step="0.01"
                    value={formData.value}
                    onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {DEAL_STATUSES.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company">Company</Label>
                  <Select value={formData.company_id} onValueChange={(value) => setFormData({ ...formData, company_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a company" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no-company">No company</SelectItem>
                      {companies.map((company) => (
                        <SelectItem key={company.id} value={company.id}>
                          {company.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact">Contact</Label>
                  <Select value={formData.contact_id} onValueChange={(value) => setFormData({ ...formData, contact_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a contact" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no-contact">No contact</SelectItem>
                      {filteredContacts.map((contact) => (
                        <SelectItem key={contact.id} value={contact.id}>
                          {contact.first_name} {contact.last_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="expected_close_date">Expected Close Date</Label>
                  <Input
                    id="expected_close_date"
                    type="date"
                    value={formData.expected_close_date}
                    onChange={(e) => setFormData({ ...formData, expected_close_date: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">
                  {editingDeal ? 'Update' : 'Create'} Deal
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {deals.map((deal) => (
          <Card key={deal.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {deal.title}
                    {getStatusBadge(deal.status)}
                  </CardTitle>
                  <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                    <span className="font-medium text-lg text-foreground">
                      {formatCurrency(deal.value)}
                    </span>
                    {deal.companies && <span>Company: {deal.companies.name}</span>}
                    {deal.contacts && (
                      <span>Contact: {deal.contacts.first_name} {deal.contacts.last_name}</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(deal)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleDelete(deal.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2 text-sm">
                {deal.expected_close_date && (
                  <p><strong>Expected Close:</strong> {new Date(deal.expected_close_date).toLocaleDateString()}</p>
                )}
                {deal.notes && <p><strong>Notes:</strong> {deal.notes}</p>}
              </div>
            </CardContent>
          </Card>
        ))}
        
        {deals.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <DollarSign className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium">No deals yet</p>
              <p className="text-muted-foreground">Get started by adding your first deal</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default DealsTab;