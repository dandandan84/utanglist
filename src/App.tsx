import { useState, useEffect, useMemo, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  Wallet, 
  Receipt, 
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface UtangItem {
  id: string;
  item: string;
  amount: number;
  status: 'Paid' | 'Unpaid';
  createdAt: number;
}

export default function App() {
  const [items, setItems] = useState<UtangItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newItem, setNewItem] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newStatus, setNewStatus] = useState<'Paid' | 'Unpaid'>('Unpaid');

  const fetchItems = async () => {
    try {
      const response = await fetch('/api/utang');
      if (!response.ok) throw new Error('Failed to fetch records');
      const data = await response.json();
      setItems(data);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        await fetch('/api/init');
        await fetchItems();
      } catch (err: any) {
        setError("Cloudflare D1 connection failed. Please ensure your API Token and Account ID are set in the Secrets panel.");
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const totalPayable = useMemo(() => {
    return items
      .filter(item => item.status === 'Unpaid')
      .reduce((sum, item) => sum + item.amount, 0);
  }, [items]);

  const totalPaid = useMemo(() => {
    return items
      .filter(item => item.status === 'Paid')
      .reduce((sum, item) => sum + item.amount, 0);
  }, [items]);

  const addItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!newItem || !newAmount) return;

    const item: UtangItem = {
      id: crypto.randomUUID(),
      item: newItem,
      amount: parseFloat(newAmount),
      status: newStatus,
      createdAt: Date.now(),
    };

    try {
      const response = await fetch('/api/utang', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      if (!response.ok) throw new Error('Failed to add item');
      setItems([item, ...items]);
      setNewItem('');
      setNewAmount('');
      setNewStatus('Unpaid');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteItem = async (id: string) => {
    try {
      const response = await fetch(`/api/utang/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete item');
      setItems(items.filter(item => item.id !== id));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleStatus = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;

    const newStatus = item.status === 'Paid' ? 'Unpaid' : 'Paid';

    try {
      const response = await fetch(`/api/utang/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) throw new Error('Failed to update status');
      setItems(items.map(i => i.id === id ? { ...i, status: newStatus } : i));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/20">
      <div className="max-w-5xl mx-auto px-4 py-8 md:py-20">
        {/* Header */}
        <header className="mb-10 space-y-4 text-center md:text-left">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-4 md:gap-6"
          >
            <div className="relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-primary to-primary/40 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <div className="relative p-1 bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 shadow-2xl">
                <img 
                  src="https://i.imgur.com/FN3Qixt.png" 
                  alt="CoyCoy Logo" 
                  className="w-20 h-20 md:w-24 md:h-24 object-contain rounded-xl"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
            <div className="space-y-1">
              <h1 className="text-4xl md:text-6xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-primary via-primary/80 to-primary/40">
                CoyCoy Utang List
              </h1>
              <p className="text-muted-foreground text-base md:text-lg max-w-2xl font-medium opacity-80">
                Track your debts and manage payments with precision.
              </p>
            </div>
          </motion.div>
        </header>

        {/* Dashboard */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 mb-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border-border/50 shadow-xl bg-card/50 backdrop-blur-sm overflow-hidden relative group hover:border-primary/50 transition-colors">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <AlertCircle className="w-12 h-12" />
              </div>
              <CardHeader className="pb-2">
                <CardDescription className="font-bold uppercase tracking-widest text-[10px] text-primary/80">Total Payable</CardDescription>
                <CardTitle className="text-2xl md:text-3xl font-black text-destructive/90">
                  {formatCurrency(totalPayable)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-[10px] md:text-xs text-muted-foreground flex items-center gap-1.5">
                  <Clock className="w-3 h-3" />
                  Pending collection
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-border/50 shadow-xl bg-card/50 backdrop-blur-sm overflow-hidden relative group hover:border-primary/50 transition-colors">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <CardHeader className="pb-2">
                <CardDescription className="font-bold uppercase tracking-widest text-[10px] text-primary/80">Total Paid</CardDescription>
                <CardTitle className="text-2xl md:text-3xl font-black text-emerald-400">
                  {formatCurrency(totalPaid)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-[10px] md:text-xs text-muted-foreground flex items-center gap-1.5">
                  <TrendingUp className="w-3 h-3" />
                  Successfully settled
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="sm:col-span-2 md:col-span-1"
          >
            <Card className="border-border/50 shadow-xl bg-card/50 backdrop-blur-sm overflow-hidden relative group hover:border-primary/50 transition-colors">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <Receipt className="w-12 h-12" />
              </div>
              <CardHeader className="pb-2">
                <CardDescription className="font-bold uppercase tracking-widest text-[10px] text-primary/80">Total Items</CardDescription>
                <CardTitle className="text-2xl md:text-3xl font-black">
                  {items.length}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-[10px] md:text-xs text-muted-foreground flex items-center gap-1.5">
                  <Plus className="w-3 h-3" />
                  Recorded entries
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
          {/* Form Section */}
          <div className="lg:col-span-4">
            <Card className="border-border/50 shadow-xl bg-card/50 backdrop-blur-sm lg:sticky lg:top-8">
              <CardHeader>
                <CardTitle className="text-lg md:text-xl">Add New Entry</CardTitle>
                <CardDescription>Record a new utang item.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={addItem} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="item" className="text-xs font-semibold uppercase tracking-wider opacity-70">Item Name</Label>
                    <Input 
                      id="item"
                      placeholder="e.g. Lunch, Coffee, etc." 
                      value={newItem}
                      onChange={(e) => setNewItem(e.target.value)}
                      className="bg-background/50 border-border/50 focus-visible:ring-primary/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="amount" className="text-xs font-semibold uppercase tracking-wider opacity-70">Amount (₱)</Label>
                    <Input 
                      id="amount"
                      type="number" 
                      placeholder="0.00" 
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                      className="bg-background/50 border-border/50 focus-visible:ring-primary/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="status" className="text-xs font-semibold uppercase tracking-wider opacity-70">Initial Status</Label>
                    <Select 
                      value={newStatus} 
                      onValueChange={(value: 'Paid' | 'Unpaid') => setNewStatus(value)}
                    >
                      <SelectTrigger id="status" className="bg-background/50 border-border/50 focus:ring-primary/50">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        <SelectItem value="Unpaid">Unpaid</SelectItem>
                        <SelectItem value="Paid">Paid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full mt-4 group bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-lg shadow-primary/20">
                    <Plus className="w-4 h-4 mr-2 group-hover:rotate-90 transition-transform" />
                    Add to List
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* List Section */}
          <div className="lg:col-span-8">
            <Card className="border-border/50 shadow-xl bg-card/50 backdrop-blur-sm min-h-[400px] overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 pb-6">
                <div>
                  <CardTitle className="text-lg md:text-xl">Utang Records</CardTitle>
                  <CardDescription>History of all recorded items.</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-24 text-center space-y-4 opacity-40">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    >
                      <Clock className="w-12 h-12" />
                    </motion.div>
                    <p className="text-lg font-medium">Syncing with Cloudflare D1...</p>
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center py-24 px-6 text-center space-y-4">
                    <AlertCircle className="w-16 h-16 text-destructive opacity-50" />
                    <div className="space-y-2">
                      <p className="text-lg font-bold text-destructive">Connection Error</p>
                      <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                        {error}
                      </p>
                    </div>
                    <Button variant="outline" onClick={fetchItems} className="mt-2">
                      Retry Connection
                    </Button>
                  </div>
                ) : items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 text-center space-y-4 opacity-20">
                    <Receipt className="w-20 h-20" />
                    <p className="text-xl font-bold tracking-tight">No records found yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent border-border/50 bg-muted/30">
                          <TableHead className="w-[40%] pl-6 py-4 font-bold uppercase tracking-widest text-[10px]">Item</TableHead>
                          <TableHead className="py-4 font-bold uppercase tracking-widest text-[10px]">Amount</TableHead>
                          <TableHead className="py-4 font-bold uppercase tracking-widest text-[10px]">Status</TableHead>
                          <TableHead className="text-right pr-6 py-4 font-bold uppercase tracking-widest text-[10px]">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <AnimatePresence mode="popLayout">
                          {items.map((item) => (
                            <motion.tr
                              key={item.id}
                              layout
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 10 }}
                              className="group border-border/30 hover:bg-primary/5 transition-colors"
                            >
                              <TableCell className="font-medium py-5 pl-6">
                                <div className="text-sm md:text-base">{item.item}</div>
                                <div className="text-[10px] text-muted-foreground mt-1 font-normal opacity-60">
                                  {new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                </div>
                              </TableCell>
                              <TableCell className="py-5 font-semibold text-sm md:text-base">
                                {formatCurrency(item.amount)}
                              </TableCell>
                              <TableCell className="py-5">
                                <button 
                                  onClick={() => toggleStatus(item.id)}
                                  className="transition-transform active:scale-90"
                                >
                                  <Badge 
                                    className={cn(
                                      "cursor-pointer px-3 py-1 text-[10px] font-bold uppercase tracking-wider border-none shadow-sm",
                                      item.status === 'Paid' 
                                        ? "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30" 
                                        : "bg-destructive/20 text-destructive hover:bg-destructive/30"
                                    )}
                                  >
                                    {item.status}
                                  </Badge>
                                </button>
                              </TableCell>
                              <TableCell className="text-right py-5 pr-6">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => deleteItem(item.id)}
                                  className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors rounded-full"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </TableCell>
                            </motion.tr>
                          ))}
                        </AnimatePresence>
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 pt-8 border-t border-border/30 text-center space-y-4">
          <div className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-primary/40">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Direct SQL Connection Active
          </div>
          <div className="flex flex-col items-center gap-1 opacity-40 hover:opacity-100 transition-opacity">
            <p className="text-[10px] font-mono">DB ID: 8e8d13db-fda2-4f1f-92ac-87184901879b</p>
            <p className="text-[10px] font-medium uppercase tracking-widest">Powered by Cloudflare D1</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
