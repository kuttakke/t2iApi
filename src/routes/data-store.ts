import { Router, type Request, type Response } from 'express';
import { dataStore } from '../services/data-store.js';

const router: Router = Router();

/**
 * POST /api/data
 * 存储数据，返回唯一 ID
 * 
 * Request body: { "data": { ... } }
 * Response: { "success": true, "id": "xxx" }
 */
router.post('/', (req: Request, res: Response) => {
  try {
    const { data } = req.body;

    if (!data || typeof data !== 'object') {
      res.status(400).json({
        success: false,
        error: 'Missing or invalid data field',
      });
      return;
    }

    const id = dataStore.save(data);
    
    res.json({
      success: true,
      id,
    });
  } catch (error) {
    console.error('Data store error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/data/:id
 * 根据 ID 获取数据
 * 
 * Response: { "success": true, "data": { ... } }
 */
router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : '';

    if (!id) {
      res.status(400).json({
        success: false,
        error: 'ID is required',
      });
      return;
    }

    const data = dataStore.get(id);

    if (!data) {
      res.status(404).json({
        success: false,
        error: 'Data not found or expired',
      });
      return;
    }

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Data retrieve error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/data
 * 获取存储统计信息
 */
router.get('/', (_req: Request, res: Response) => {
  const stats = dataStore.getStats();
  res.json({
    success: true,
    data: stats,
  });
});

export default router;
