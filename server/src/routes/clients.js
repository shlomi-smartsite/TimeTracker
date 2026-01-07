import express from 'express';
import prisma from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all clients for user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const clients = await prisma.client.findMany({
      where: { userId: req.user.userId },
      include: {
        _count: {
          select: { 
            projects: true,
            timeEntries: true 
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(clients);
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({ error: 'שגיאה בטעינת הלקוחות' });
  }
});

// Create new client
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, email, phone, color } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'שם הלקוח הוא שדה חובה' });
    }

    const client = await prisma.client.create({
      data: {
        name,
        email: email || null,
        phone: phone || null,
        color: color || '#4A90E2',
        userId: req.user.userId
      }
    });

    res.status(201).json(client);
  } catch (error) {
    console.error('Create client error:', error);
    res.status(500).json({ error: 'שגיאה ביצירת הלקוח' });
  }
});

// Update client
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, color } = req.body;

    const client = await prisma.client.updateMany({
      where: { 
        id: parseInt(id),
        userId: req.user.userId 
      },
      data: {
        ...(name && { name }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(color && { color })
      }
    });

    if (client.count === 0) {
      return res.status(404).json({ error: 'לקוח לא נמצא' });
    }

    const updatedClient = await prisma.client.findUnique({
      where: { id: parseInt(id) }
    });

    res.json(updatedClient);
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({ error: 'שגיאה בעדכון הלקוח' });
  }
});

// Delete client
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const client = await prisma.client.deleteMany({
      where: { 
        id: parseInt(id),
        userId: req.user.userId 
      }
    });

    if (client.count === 0) {
      return res.status(404).json({ error: 'לקוח לא נמצא' });
    }

    res.json({ message: 'לקוח נמחק בהצלחה' });
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({ error: 'שגיאה במחיקת הלקוח' });
  }
});

export default router;
