const express = require('express');
const router = express.Router();
const { Report, User } = require('../models');
const { sendReportSubmissionEmail, sendReportResolvedEmail } = require('../middlewares/emailservice');

// Create a report
router.post('/', async (req, res) => {
    try {
        const { listingId, userID, reason, description } = req.body;
        
        // Log request body for debugging
        console.log('Request Body:', req.body);

        // Create the new report
        const newReport = await Report.create({
            listingId,
            userID,
            reason,
            description,
            date: new Date(), // Automatically set by Sequelize due to defaultValue: DataTypes.NOW
            status: 'Pending' // Automatically set by Sequelize due to defaultValue: 'Pending'
        });

        // Retrieve the user to get their email
        const user = await User.findByPk(userID);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Send report submission email
        await sendReportSubmissionEmail(user, newReport);

        res.status(201).json(newReport);
    } catch (error) {
        console.error("Error creating report:", error);
        res.status(500).json({ error: error.message, error });
    }
});

// Get all reports
router.get('/', async (req, res) => {
    try {
        const reports = await Report.findAll({
            include: [{ model: User, attributes: ['email', 'username', 'userID'] }]
        });
        res.status(200).json(reports);
    } catch (error) {
        console.error("Error fetching reports:", error);
        res.status(500).json({ error: error.message });
    }
});

// Get report by ID
router.get('/:id', async (req, res) => {
    try {
        const report = await Report.findByPk(req.params.id, { include: [{ model: User, attributes: ['email', 'username', 'userID'] }] });
        if (!report) {
            return res.status(404).json({ error: 'Report not found' });
        }
        res.status(200).json(report);
    } catch (error) {
        console.error("Error fetching report by ID:", error);
        res.status(500).json({ error: error.message });
    }
});

// Update report status
router.put('/:id', async (req, res) => {
    try {
        const { status } = req.body;
        const report = await Report.findByPk(req.params.id, { include: [{ model: User, attributes: ['email', 'username'] }] });
        if (!report) {
            return res.status(404).json({ error: 'Report not found' });
        }
        report.status = status;
        await report.save();

        // Send email notification if status is resolved
        if (status === 'Resolved') {
            await sendReportResolvedEmail(report.User, report);
        }

        res.status(200).json(report);
    } catch (error) {
        console.error("Error updating report status:", error);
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
        console.error("Error deleting report:", error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
