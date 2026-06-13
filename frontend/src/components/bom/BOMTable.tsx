import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Plus, Trash2, Download, Edit2, Check, X } from 'lucide-react';
import api from '@/lib/api';
import { formatCurrency, totalBOM, cn } from '@/lib/utils';

const STOCK_COLORS: Record<string, string> = {
  in_stock: 'text-success bg-success/10',
  low: 'text-amber bg-amber/10',
  out_of_stock: 'text-danger bg-danger/10',
  on_order: 'text-indigo bg-indigo/10',
};

const STOCK_LABELS: Record<string, string> = {
  in_stock: 'In Stock', low: 'Low', out_of_stock: 'Out of Stock', on_order: 'On Order',
};

export default function BOMTable({ projectId, orgId, currency }: { projectId: string; orgId: string; currency: string }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<any>({});
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState({ part_name: '', quantity: 1, unit: 'pcs', supplier: '', unit_cost: 0, stock_status: 'in_stock' });
  const qc = useQueryClient();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['bom', projectId],
    queryFn: () => api.get(`/bom?project_id=${projectId}`).then(r => r.data),
    enabled: !!projectId,
  });

  const refetch = () => qc.invalidateQueries({ queryKey: ['bom', projectId] });

  const handleAdd = async () => {
    if (!newItem.part_name) return;
    await api.post('/bom', { ...newItem, project_id: projectId, org_id: orgId, currency });
    setNewItem({ part_name: '', quantity: 1, unit: 'pcs', supplier: '', unit_cost: 0, stock_status: 'in_stock' });
    setShowAdd(false);
    refetch();
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    await api.patch(`/bom/${editingId}`, editData);
    setEditingId(null);
    refetch();
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/bom/${id}`);
    refetch();
  };

  const total = totalBOM(items);

  return (
    <div className="p-6 h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-semibold">Bill of Materials</h2>
          <p className="text-text-muted text-sm mt-0.5">Total: <span className="text-text-primary font-medium">{formatCurrency(total, currency)}</span></p>
        </div>
        <div className="flex gap-2">
          <a href={`/api/bom/export/${projectId}`} className="btn-ghost text-sm flex items-center gap-2">
            <Download size={14} /> Export CSV
          </a>
          <button onClick={() => setShowAdd(true)} className="btn-primary text-sm flex items-center gap-2">
            <Plus size={14} /> Add part
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06]">
                {['Part Name', 'Qty', 'Unit', 'Supplier', 'Unit Cost', 'Total', 'Stock', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs text-text-muted font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-text-muted">Loading…</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-text-muted">No parts yet. Add your first component.</td></tr>
              ) : (
                items.map((item: any) => (
                  <motion.tr key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                    {editingId === item.id ? (
                      <>
                        <td className="px-4 py-2"><input value={editData.part_name} onChange={e => setEditData({ ...editData, part_name: e.target.value })} className="input-field py-1 text-xs" /></td>
                        <td className="px-4 py-2"><input type="number" value={editData.quantity} onChange={e => setEditData({ ...editData, quantity: +e.target.value })} className="input-field py-1 text-xs w-16" /></td>
                        <td className="px-4 py-2"><input value={editData.unit} onChange={e => setEditData({ ...editData, unit: e.target.value })} className="input-field py-1 text-xs w-16" /></td>
                        <td className="px-4 py-2"><input value={editData.supplier || ''} onChange={e => setEditData({ ...editData, supplier: e.target.value })} className="input-field py-1 text-xs" /></td>
                        <td className="px-4 py-2"><input type="number" value={editData.unit_cost} onChange={e => setEditData({ ...editData, unit_cost: +e.target.value })} className="input-field py-1 text-xs w-20" /></td>
                        <td className="px-4 py-2 text-text-muted">{formatCurrency(editData.unit_cost * editData.quantity, currency)}</td>
                        <td className="px-4 py-2">
                          <select value={editData.stock_status} onChange={e => setEditData({ ...editData, stock_status: e.target.value })} className="input-field py-1 text-xs">
                            {Object.entries(STOCK_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex gap-1">
                            <button onClick={handleSaveEdit} className="text-success hover:bg-success/10 p-1 rounded"><Check size={14} /></button>
                            <button onClick={() => setEditingId(null)} className="text-text-muted hover:bg-white/[0.06] p-1 rounded"><X size={14} /></button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3 font-medium">{item.part_name}{item.part_number && <span className="ml-1 text-xs text-text-muted font-mono">#{item.part_number}</span>}</td>
                        <td className="px-4 py-3 text-text-secondary">{item.quantity}</td>
                        <td className="px-4 py-3 text-text-muted">{item.unit}</td>
                        <td className="px-4 py-3 text-text-secondary">{item.supplier ? <a href={item.supplier_url || '#'} target="_blank" rel="noopener noreferrer" className="hover:text-primary">{item.supplier}</a> : <span className="text-text-muted">—</span>}</td>
                        <td className="px-4 py-3 font-mono text-text-secondary">{formatCurrency(item.unit_cost, currency)}</td>
                        <td className="px-4 py-3 font-mono font-medium">{formatCurrency(item.unit_cost * item.quantity, currency)}</td>
                        <td className="px-4 py-3"><span className={cn('badge text-xs', STOCK_COLORS[item.stock_status])}>{STOCK_LABELS[item.stock_status]}</span></td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            <button onClick={() => { setEditingId(item.id); setEditData({ ...item }); }} className="text-text-muted hover:text-text-primary hover:bg-white/[0.06] p-1 rounded transition-all"><Edit2 size={13} /></button>
                            <button onClick={() => handleDelete(item.id)} className="text-text-muted hover:text-danger hover:bg-danger/10 p-1 rounded transition-all"><Trash2 size={13} /></button>
                          </div>
                        </td>
                      </>
                    )}
                  </motion.tr>
                ))
              )}

              {/* Add row */}
              {showAdd && (
                <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-white/[0.04] bg-primary/5">
                  <td className="px-4 py-2"><input value={newItem.part_name} onChange={e => setNewItem({ ...newItem, part_name: e.target.value })} placeholder="Part name" className="input-field py-1 text-xs" autoFocus /></td>
                  <td className="px-4 py-2"><input type="number" value={newItem.quantity} onChange={e => setNewItem({ ...newItem, quantity: +e.target.value })} className="input-field py-1 text-xs w-16" /></td>
                  <td className="px-4 py-2"><input value={newItem.unit} onChange={e => setNewItem({ ...newItem, unit: e.target.value })} className="input-field py-1 text-xs w-16" /></td>
                  <td className="px-4 py-2"><input value={newItem.supplier} onChange={e => setNewItem({ ...newItem, supplier: e.target.value })} placeholder="Supplier" className="input-field py-1 text-xs" /></td>
                  <td className="px-4 py-2"><input type="number" value={newItem.unit_cost} onChange={e => setNewItem({ ...newItem, unit_cost: +e.target.value })} className="input-field py-1 text-xs w-20" /></td>
                  <td className="px-4 py-2 text-text-muted font-mono">{formatCurrency(newItem.unit_cost * newItem.quantity, currency)}</td>
                  <td className="px-4 py-2">
                    <select value={newItem.stock_status} onChange={e => setNewItem({ ...newItem, stock_status: e.target.value })} className="input-field py-1 text-xs">
                      {Object.entries(STOCK_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex gap-1">
                      <button onClick={handleAdd} className="text-success hover:bg-success/10 p-1 rounded"><Check size={14} /></button>
                      <button onClick={() => setShowAdd(false)} className="text-text-muted hover:bg-white/[0.06] p-1 rounded"><X size={14} /></button>
                    </div>
                  </td>
                </motion.tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
