const express = require('express');
const { Rewards, Redemption, UserDetails } = require('../models');
const upload = require('../config/multer');
const router = express.Router();
const path = require('path');
const fs = require('fs');

// Serve static files from the 'uploads' directory
router.use('/uploads', express.static(path.join(__dirname, '../uploads')));

const convertImageToBase64 = (imagePath) => {
    console.log(`Converting image at path: ${imagePath}`);
    const bitmap = fs.readFileSync(imagePath);
    const base64String = Buffer.from(bitmap).toString('base64');
    console.log(`Base64 string generated (first 100 characters): ${base64String.substring(0, 100)}`);
    return base64String;
};

// Create a new reward
router.post('/', upload.single('image'), async (req, res) => {
    try {
        const { name, description, pointsRequired } = req.body;
        let imageBase64 = null;

        if (req.file) {
            const imagePath = path.join(__dirname, '../uploads', req.file.filename);
            imageBase64 = convertImageToBase64(imagePath);

            // Optionally, delete the file after conversion
            fs.unlinkSync(imagePath);

            // Log to ensure the file was deleted
            console.log(`File at path ${imagePath} deleted after conversion.`);
        } else {
            console.log('No file uploaded.');
        }

        console.log('Final Base64 image string:', imageBase64.substring(0, 100));

        const reward = await Rewards.create({
            name,
            description,
            pointsRequired,
            image: imageBase64 // Save the base64 string to the database
        });

        res.status(201).json(reward);
    } catch (err) {
        console.error('Error in POST /reward:', err.message);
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
                    attributes: ['rewardID', 'name', 'description', 'image']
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

router.get('/redemptions/:userID', async (req, res) => {
    try {
        const { userID } = req.params;
        const redemptions = await Redemption.findAll({
            where: { userID },
            include: [
                { 
                    model: Rewards, 
                    attributes: ['rewardID', 'name', 'pointsRequired']  // Ensure reward name is included
                }
            ]
        });

        if (!redemptions || redemptions.length === 0) {
            return res.status(404).json({ error: 'No redemptions found for this user' });
        }

        // Map the response to include the required fields
        const response = redemptions.map(redemption => ({
            redemptionID: redemption.redemptionID,
            rewardName: redemption.Reward?.name || 'Unknown Reward',  // Safely access reward name
            pointsUsed: redemption.pointsDeducted,
            redeemedAt: redemption.redeemedAt
        }));

        res.status(200).json(response);
    } catch (err) {
        console.error('Error fetching redemptions:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get all rewards
router.get('/', async (req, res) => {
    try {
        const rewards = await Rewards.findAll();
        
        const rewardsWithBase64Images = rewards.map(reward => {
            if (reward.image) {
                return {
                    ...reward.toJSON(),
                    image: `data:image/jpeg;base64,${reward.image}`
                };
            }
            return reward;
        });

        res.status(200).json(rewardsWithBase64Images);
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
        console.log(reward)
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update a reward
router.put('/:id', upload.single('image'), async (req, res) => {
    try {
        const { name, description, pointsRequired } = req.body;
        const image = req.file ? `/uploads/${req.file.filename}` : null;

        const reward = await Rewards.findByPk(req.params.id);
        if (!reward) {
            return res.status(404).json({ error: 'Reward not found' });
        }

        if (image && reward.image) {
            const oldImagePath = path.join(__dirname, '..', reward.image);
            fs.unlink(oldImagePath, (err) => {
                if (err) console.error('Failed to delete old image:', err);
            });
        }

        reward.name = name;
        reward.description = description;
        reward.pointsRequired = pointsRequired;
        reward.image = image || reward.image;

        await reward.save();
        res.status(200).json(reward);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete a reward
router.delete('/:id', async (req, res) => {
    try {
        const reward = await Rewards.findByPk(req.params.id);
        if (!reward) {
            return res.status(404).json({ error: 'Reward not found' });
        }

        if (reward.image) {
            const imagePath = path.join(__dirname, '..', reward.image);
            fs.unlink(imagePath, (err) => {
                if (err) console.error('Failed to delete image:', err);
            });
        }

        await reward.destroy();
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


const { sendRedemptionEmail } = require('../middlewares/emailservice'); 


// Redeem a reward
router.post('/:id/redeem', async (req, res) => {
    try {
        const { userID } = req.body;
        const reward = await Rewards.findByPk(req.params.id);
        const user = await UserDetails.findByPk(userID);

        if (!reward) {
            return res.status(404).json({ error: 'Reward not found' });
        }

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Check if the user has already redeemed this reward
        const existingRedemption = await Redemption.findOne({
            where: {
                userID: userID,
                rewardID: reward.rewardID,
            },
        });

        if (existingRedemption) {
            return res.status(400).json({ error: 'You have already redeemed this reward.' });
        }

        if (user.points < reward.pointsRequired) {
            return res.status(400).json({ error: 'Not enough points to redeem this reward' });
        }

        user.points -= reward.pointsRequired;
        await user.save();

        const redemption = await Redemption.create({
            userID,
            rewardID: reward.rewardID,
            pointsDeducted: reward.pointsRequired,  // Save points deducted
            redeemedAt: new Date(),
        });

        // Send redemption email
        await sendRedemptionEmail(user, reward);

        res.status(201).json({ redemption });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get points of a user by userID
// Get points of a user by userID
router.get('/user/:userID', async (req, res) => {
    try {
        const { userID } = req.params;
        const user = await UserDetails.findByPk(userID, {
            attributes: ['points', 'pointsEarned', 'tier'],
        });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.status(200).json({
            points: user.points,
            pointsEarned: user.pointsEarned,
            tier: user.tier,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});



// Credit/Deduct points (staff side)
router.post('/points', async (req, res) => {
    try {
        const { userID, points } = req.body; // points can be positive (credit) or negative (deduct)

        const userDetails = await UserDetails.findOne({ where: { userID } });

        if (!userDetails) {
            return res.status(404).json({ error: 'User not found' });
        }

        userDetails.points += parseInt(points); // Credit or deduct points
        if (points > 0) {
            userDetails.pointsEarned += parseInt(points); // Add points to pointsEarned if positive
        }

        // Update tier
        userDetails.updateTier();
        await userDetails.save();

        res.status(200).json({ message: `Points ${points >= 0 ? 'credited' : 'deducted'} successfully`, userDetails });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/user/:userID', async (req, res) => {
    try {
        const { userID } = req.params;
        const user = await UserDetails.findByPk(userID);
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Return user details including tier
        res.status(200).json({
            userID: user.userID,
            points: user.points,
            tier: user.tier
        });
    } catch (err) {
        console.error('Error fetching user details:', err);
        res.status(500).json({ error: err.message });
    }
});



module.exports = router;

// // Credit points to the user for posting an item
// const pointsToCredit = 20; // Example: 20 points per item posted
// const userDetails = await UserDetails.findOne({ where: { userID } });

// if (!userDetails) {
//     return res.status(404).json({ error: 'User not found' });
// }

// // Update user's points
// userDetails.points += pointsToCredit;
// userDetails.pointsEarned += pointsToCredit; // Add to pointsEarned
// userDetails.updateTier(); // Update tier based on new points total
// await userDetails.save();