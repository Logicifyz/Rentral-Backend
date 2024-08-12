const express = require('express');
const router = express.Router();
const { Follow, User } = require('../models');
// Follow a user
router.post("/follow", async (req, res) => {
    try {
        const { followerID, followedID } = req.body;
        
        // Prevent self-following
        if (followerID === followedID) {
            return res.status(400).json({ error: 'You cannot follow yourself.' });
        }

        const existingFollow = await Follow.findOne({ where: { followerID, followedID } });
        if (existingFollow) {
            return res.status(400).json({ error: 'You are already following this user.' });
        }

        const follow = await Follow.create({ followerID, followedID });
        res.status(201).json(follow);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}); 

// Unfollow a user
router.delete("/unfollow", async (req, res) => {
    try {
        const { followerID, followedID } = req.body;
        console.log(followerID, followedID);
        const follow = await Follow.findOne({ where: { followerID, followedID } });
        if (!follow) {
            return res.status(404).json({ error: 'Follow relationship not found.' });
        }
        await follow.destroy();
        res.status(200).json({ message: 'Unfollowed successfully.' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get followers of a specific user
router.get("/:id/followers", async (req, res) => {
    try {
        const followedID = req.params.id;
        const followers = await Follow.findAll({
            where: { followedID },
            include: [{
                model: User,  // Assuming your User model is imported and associated with Follow
                as: 'Follower',  // Alias for the join (based on your model associations)
                attributes: ['userID', 'username']  // Return userID and username
            }],
            attributes: []  // Exclude Follow table attributes from the result
        });

        // Map followers to only return userID and username
        const followersData = followers.map(follow => ({
            userID: follow.Follower.userID,
            username: follow.Follower.username
        }));

        res.status(200).json(followersData);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get users that a specific user is following
router.get("/:id/following", async (req, res) => {
    try {
        const followerID = req.params.id;
        const following = await Follow.findAll({
            where: { followerID },
            include: [{
                model: User,  // Assuming your User model is imported and associated with Follow
                as: 'Followed',  // Alias for the join (based on your model associations)
                attributes: ['userID', 'username']  // Return userID and username
            }],
            attributes: []  // Exclude Follow table attributes from the result
        });

        // Map following to only return userID and username
        const followingData = following.map(follow => ({
            userID: follow.Followed.userID,
            username: follow.Followed.username
        }));

        res.status(200).json(followingData);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


module.exports = router;
