import express from 'express';
import prisma from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all projects for user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      where: { userId: req.user.userId },
      include: {
        client: true,
        _count: {
          select: { timeEntries: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(projects);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'שגיאה בטעינת הפרויקטים' });
  }
});

// Create new project
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, description, color, clientId, hourlyRate } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'שם הפרויקט הוא שדה חובה' });
    }

    const project = await prisma.project.create({
      data: {
        name,
        description,
        color: color || '#7ED321',
        hourlyRate: hourlyRate ? parseFloat(hourlyRate) : null,
        clientId: clientId ? parseInt(clientId) : null,
        userId: req.user.userId
      },
      include: { client: true }
    });

    res.status(201).json(project);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'שגיאה ביצירת הפרויקט' });
  }
});

// Update project
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, color, clientId, hourlyRate, isActive } = req.body;

    const project = await prisma.project.updateMany({
      where: { 
        id: parseInt(id),
        userId: req.user.userId 
      },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(color && { color }),
        ...(clientId !== undefined && { clientId: clientId ? parseInt(clientId) : null }),
        ...(hourlyRate !== undefined && { hourlyRate: hourlyRate ? parseFloat(hourlyRate) : null }),
        ...(isActive !== undefined && { isActive })
      }
    });

    if (project.count === 0) {
      return res.status(404).json({ error: 'פרויקט לא נמצא' });
    }

    const updatedProject = await prisma.project.findUnique({
      where: { id: parseInt(id) },
      include: { client: true }
    });

    res.json(updatedProject);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: 'שגיאה בעדכון הפרויקט' });
  }
});

// Delete project
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.deleteMany({
      where: { 
        id: parseInt(id),
        userId: req.user.userId 
      }
    });

    if (project.count === 0) {
      return res.status(404).json({ error: 'פרויקט לא נמצא' });
    }

    res.json({ message: 'פרויקט נמחק בהצלחה' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'שגיאה במחיקת הפרויקט' });
  }
});

export default router;
