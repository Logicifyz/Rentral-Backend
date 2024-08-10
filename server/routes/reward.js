const express = require('express');
const { Rewards, Redemption, UserDetails } = require('../models'); // Adjust path as needed
const upload = require('../config/multer'); // Adjust path as needed
const router = express.Router();

// Create a new reward
router.post('/', upload.single('image'), async (req, res) => {
    try {
        const { name, description, pointsRequired } = req.body;
        const image = req.file ? req.file.buffer : null;

        const reward = await Rewards.create({
            name,
            description,
            pointsRequired,
            image
        });

        res.status(201).json(reward);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Fetch all redemptions (for staff to see all redemptions)
router.get('/redemptions', async (req, res) => {
    try {
        const redemptions = await Redemption.findAll({
            include: [
                {
                    model: UserDetails,
                    attributes: ['userID', 'firstName', 'lastName', 'email']
                },
                {
                    model: Rewards,
                    attributes: ['rewardID', 'name', 'description']
                }
            ]
        });

        if (!redemptions.length) {
            return res.status(404).json({ error: 'No redemptions found' });
        }

        res.status(200).json(redemptions);
    } catch (err) {
        console.error('Error fetching redemptions:', err);
        res.status(500).json({ error: err.message });
    }
});


// Fetch redemptions by userID (for user to see their own redemptions)
router.get('/redemptions/:userID', async (req, res) => {
    try {
        const { userID } = req.params;
        const redemptions = await Redemption.findAll({
            where: { userID },
            include: [
                { model: Rewards, attributes: ['rewardID', 'name', 'description'] }
            ]
        });
        if (redemptions.length === 0) {
            return res.status(404).json({ error: 'No redemptions found for this user' });
        }
        res.status(200).json(redemptions);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}); 

// Get all rewards
router.get('/', async (req, res) => {
    try {
        const rewards = await Rewards.findAll();
        console.log('Rewards fetched from database:', rewards); // Check the server log
        res.status(200).json(rewards);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get a specific reward by ID
router.get('/:id', async (req, res) => {
    try {
        const reward = await Rewards.findByPk(req.params.id);
        if (!reward) {
            return res.status(404).json({ error: 'Reward not found' });
        }
        res.status(200).json(reward);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update a reward
router.put('/:id', upload.single('image'), async (req, res) => {
    try {
        const { name, description, pointsRequired } = req.body;
        const image = req.file ? req.file.buffer : null;

        const reward = await Rewards.findByPk(req.params.id);
        if (!reward) {
            return res.status(404).json({ error: 'Reward not found' });
        }

        reward.name = name || reward.name;
        reward.description = description || reward.description;
        reward.pointsRequired = pointsRequired || reward.pointsRequired;
        reward.image = image || reward.image;

        await reward.save();

        res.status(200).json(reward);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Delete a reward
router.delete('/:id', async (req, res) => {
    try {
        const reward = await Rewards.findByPk(req.params.id);
        if (!reward) {
            return res.status(404).json({ error: 'Reward not found' });
        }

        await reward.destroy();
        res.status(200).json({ message: 'Reward deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Redeem a reward
router.post('/:id/redeem', async (req, res) => {
    try {
        const { userID } = req.body;

        const reward = await Rewards.findByPk(req.params.id);
        const userDetails = await UserDetails.findOne({ where: { userID } });

        if (!reward) {
            return res.status(404).json({ error: 'Reward not found' });
        }

        if (userDetails.points < reward.pointsRequired) {
            return res.status(400).json({ error: 'Not enough points to redeem this reward' });
        }

        userDetails.points -= reward.pointsRequired;
        await userDetails.save();

        const redemption = await Redemption.create({
            userID: userDetails.userID,
            rewardID: reward.rewardID,
            pointsDeducted: reward.pointsRequired,
        });

        res.status(200).json({ message: 'Reward redeemed successfully', redemption });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});


// Credit/Deduct points (staff side)
// Example in your points credit/deduct route
router.post('/points', async (req, res) => {
    try {
        const { userID, points } = req.body; // points can be positive (credit) or negative (deduct)

        const userDetails = await UserDetails.findOne({ where: { userID } });

        if (!userDetails) {
            return res.status(404).json({ error: 'User not found' });
        }

        userDetails.points += points; // Credit or deduct points
        if (points > 0) {
            userDetails.pointsEarned += points; // Add points to pointsEarned if positive
        }

        // Update tier
        userDetails.updateTier();
        await userDetails.save();

        res.status(200).json({ message: `Points ${points >= 0 ? 'credited' : 'deducted'} successfully`, userDetails });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


module.exports = router;
