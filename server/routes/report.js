const express = require('express');
const router = express.Router();
const { Report } = require('../models');

// Create a report
router.post('/', async (req, res) => {
    try {
        const { listingId, userID, reason, description } = req.body;
        const newReport = await Report.create({
            listingId,
            userID,
            reason,
            description,
            date: new Date(), // Automatically set by Sequelize due to defaultValue: DataTypes.NOW
            status: 'Pending' // Automatically set by Sequelize due to defaultValue: 'Pending'
        });
        res.status(201).json(newReport);
    } catch (error) {
        res.status(500).json({ error: error.message, error });
    }
});

// Get all reports
router.get('/', async (req, res) => {
    try {
        const reports = await Report.findAll();
        res.status(200).json(reports);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get report by ID
router.get('/:id', async (req, res) => {
    try {
        const report = await Report.findByPk(req.params.id);
        if (!report) {
            return res.status(404).json({ error: 'Report not found' });
        }
        res.status(200).json(report);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update report status
router.put('/:id', async (req, res) => {
    try {
        const { status } = req.body;
        const report = await Report.findByPk(req.params.id);
        if (!report) {
            return res.status(404).json({ error: 'Report not found' });
        }
        report.status = status;
        await report.save();
        res.status(200).json(report);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete a report
router.delete('/:id', async (req, res) => {
    try {
        const report = await Report.findByPk(req.params.id);
        if (!report) {
            return res.status(404).json({ error: 'Report not found' });
        }
        await report.destroy();
        res.status(200).json({ message: 'Report deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
