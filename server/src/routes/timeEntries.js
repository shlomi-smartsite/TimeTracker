import express from 'express';
import prisma from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all time entries for user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate, projectId, clientId } = req.query;
    
    const where = {
      userId: req.user.userId,
      ...(startDate && { startTime: { gte: new Date(startDate) } }),
      ...(endDate && { endTime: { lte: new Date(endDate) } }),
      ...(projectId && { projectId: parseInt(projectId) }),
      ...(clientId && { clientId: parseInt(clientId) })
    };

    const timeEntries = await prisma.timeEntry.findMany({
      where,
      include: {
        project: true,
        client: true
      },
      orderBy: { startTime: 'desc' }
    });

    res.json(timeEntries);
  } catch (error) {
    console.error('Get time entries error:', error);
    res.status(500).json({ error: 'שגיאה בטעינת רשומות הזמן' });
  }
});

// Get active time entry (currently running)
router.get('/active', authenticateToken, async (req, res) => {
  try {
    const activeEntry = await prisma.timeEntry.findFirst({
      where: {
        userId: req.user.userId,
        endTime: null
      },
      include: {
        project: true,
        client: true
      }
    });

    res.json(activeEntry);
  } catch (error) {
    console.error('Get active entry error:', error);
    res.status(500).json({ error: 'שגיאה בטעינת טיימר פעיל' });
  }
});

// Start new time entry
router.post('/start', authenticateToken, async (req, res) => {
  try {
    const { description, projectId, clientId, tags, sessionId } = req.body;

    // Check if there's already an active timer
    const existingActive = await prisma.timeEntry.findFirst({
      where: {
        userId: req.user.userId,
        endTime: null
      }
    });

    if (existingActive) {
      return res.status(400).json({ error: 'יש כבר טיימר פעיל. עצור אותו לפני שתתחיל חדש' });
    }

    const timeEntry = await prisma.timeEntry.create({
      data: {
        description: description || null,
        startTime: new Date(),
        projectId: projectId || null,
        clientId: clientId || null,
        tags: tags ? JSON.stringify(tags) : null,
        sessionId: sessionId || null,
        userId: req.user.userId
      },
      include: {
        project: true,
        client: true
      }
    });

    res.status(201).json(timeEntry);
  } catch (error) {
    console.error('Start timer error:', error);
    res.status(500).json({ error: 'שגיאה בהפעלת הטיימר' });
  }
});

// Stop time entry
router.post('/stop/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const endTime = new Date();

    const entry = await prisma.timeEntry.findFirst({
      where: {
        id: parseInt(id),
        userId: req.user.userId,
        endTime: null
      }
    });

    if (!entry) {
      return res.status(404).json({ error: 'טיימר פעיל לא נמצא' });
    }

    const duration = Math.floor((endTime - entry.startTime) / 1000); // in seconds

    const updatedEntry = await prisma.timeEntry.update({
      where: { id: parseInt(id) },
      data: {
        endTime,
        duration
      },
      include: {
        project: true,
        client: true
      }
    });

    res.json(updatedEntry);
  } catch (error) {
    console.error('Stop timer error:', error);
    res.status(500).json({ error: 'שגיאה בעצירת הטיימר' });
  }
});

// Update time entry
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { description, projectId, clientId, tags, startTime, endTime } = req.body;

    const updateData = {
      ...(description !== undefined && { description }),
      ...(projectId !== undefined && { projectId }),
      ...(clientId !== undefined && { clientId }),
      ...(tags !== undefined && { tags: tags ? JSON.stringify(tags) : null }),
      ...(startTime && { startTime: new Date(startTime) }),
      ...(endTime !== undefined && { endTime: endTime ? new Date(endTime) : null })
    };

    // Recalculate duration if both times are present
    if (updateData.startTime || updateData.endTime) {
      const entry = await prisma.timeEntry.findUnique({
        where: { id: parseInt(id) }
      });
      
      const start = updateData.startTime || entry.startTime;
      const end = updateData.endTime || entry.endTime;
      
      if (start && end) {
        updateData.duration = Math.floor((new Date(end) - new Date(start)) / 1000);
      }
    }

    const timeEntry = await prisma.timeEntry.updateMany({
      where: {
        id: parseInt(id),
        userId: req.user.userId
      },
      data: updateData
    });

    if (timeEntry.count === 0) {
      return res.status(404).json({ error: 'רשומת זמן לא נמצאה' });
    }

    const updatedEntry = await prisma.timeEntry.findUnique({
      where: { id: parseInt(id) },
      include: {
        project: true,
        client: true
      }
    });

    res.json(updatedEntry);
  } catch (error) {
    console.error('Update time entry error:', error);
    res.status(500).json({ error: 'שגיאה בעדכון רשומת הזמן' });
  }
});

// Delete time entry
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const timeEntry = await prisma.timeEntry.deleteMany({
      where: {
        id: parseInt(id),
        userId: req.user.userId
      }
    });

    if (timeEntry.count === 0) {
      return res.status(404).json({ error: 'רשומת זמן לא נמצאה' });
    }

    res.json({ message: 'רשומת זמן נמחקה בהצלחה' });
  } catch (error) {
    console.error('Delete time entry error:', error);
    res.status(500).json({ error: 'שגיאה במחיקת רשומת הזמן' });
  }
});

// Get statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const where = {
      userId: req.user.userId,
      endTime: { not: null },
      ...(startDate && { startTime: { gte: new Date(startDate) } }),
      ...(endDate && { endTime: { lte: new Date(endDate) } })
    };

    const entries = await prisma.timeEntry.findMany({
      where,
      include: {
        project: true,
        client: true
      }
    });

    // Calculate total time
    const totalSeconds = entries.reduce((sum, entry) => sum + (entry.duration || 0), 0);

    // Group by project
    const byProject = {};
    const byClient = {};
    
    entries.forEach(entry => {
      if (entry.project) {
        if (!byProject[entry.project.id]) {
          byProject[entry.project.id] = {
            project: entry.project,
            duration: 0,
            count: 0
          };
        }
        byProject[entry.project.id].duration += entry.duration || 0;
        byProject[entry.project.id].count += 1;
      }

      if (entry.client) {
        if (!byClient[entry.client.id]) {
          byClient[entry.client.id] = {
            client: entry.client,
            duration: 0,
            count: 0
          };
        }
        byClient[entry.client.id].duration += entry.duration || 0;
        byClient[entry.client.id].count += 1;
      }
    });

    res.json({
      totalSeconds,
      totalEntries: entries.length,
      byProject: Object.values(byProject),
      byClient: Object.values(byClient)
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'שגיאה בטעינת הסטטיסטיקות' });
  }
});

export default router;
