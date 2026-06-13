import { Router } from 'express';
import { supabase } from '../lib/supabase';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
const router = Router();

router.get('/', async (req: AuthRequest, res) => {
  const { project_id } = req.query;
  if (!project_id) throw new AppError('project_id required');
  const { data, error } = await supabase.from('bom_items').select('*').eq('project_id', project_id as string).order('created_at', { ascending: true });
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.post('/', async (req: AuthRequest, res) => {
  const { project_id, org_id, part_name, part_number, quantity, unit, supplier, supplier_url, unit_cost, currency, stock_status, notes } = req.body;
  if (!project_id || !org_id || !part_name) throw new AppError('project_id, org_id, part_name required');
  const { data, error } = await supabase.from('bom_items').insert({ project_id, org_id, part_name, part_number, quantity: quantity || 1, unit: unit || 'pcs', supplier, supplier_url, unit_cost: unit_cost || 0, currency: currency || 'INR', stock_status: stock_status || 'in_stock', notes, created_by: req.userId! }).select().single();
  if (error) throw new AppError(error.message);
  res.status(201).json(data);
});

router.patch('/:id', async (req: AuthRequest, res) => {
  const { part_name, part_number, quantity, unit, supplier, supplier_url, unit_cost, currency, stock_status, notes } = req.body;
  const { data, error } = await supabase.from('bom_items').update({ part_name, part_number, quantity, unit, supplier, supplier_url, unit_cost, currency, stock_status, notes }).eq('id', req.params.id).select().single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.delete('/:id', async (req: AuthRequest, res) => {
  await supabase.from('bom_items').delete().eq('id', req.params.id);
  res.json({ message: 'BOM item deleted' });
});

router.get('/export/:project_id', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('bom_items').select('*').eq('project_id', req.params.project_id);
  if (error) throw new AppError(error.message);
  const csv = ['Part Name,Part Number,Quantity,Unit,Supplier,Unit Cost,Currency,Stock Status,Notes',
    ...(data || []).map((i: any) => `"${i.part_name}","${i.part_number||''}",${i.quantity},"${i.unit}","${i.supplier||''}",${i.unit_cost},"${i.currency}","${i.stock_status}","${i.notes||''}"`)
  ].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=bom-${req.params.project_id}.csv`);
  res.send(csv);
});

export default router;
