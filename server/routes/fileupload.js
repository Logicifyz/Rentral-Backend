const express = require('express');
const multer = require('multer');
const router = express.Router();
const { UserDetails } = require('../models'); // Adjust import based on actual file structure
const app = express();
const port = 3001;

// Setup multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.post('/upload', upload.fields([{ name: 'profilePic' }, { name: 'bannerPic' }]), async (req, res) => {
    const { userId } = req.body; // Assuming the userId is sent in the body

    try {
        const user = await UserDetails.findByPk(userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        let updated = false;

        if (req.files.profilePic) {
            user.profilePic = req.files.profilePic[0].buffer;
            updated = true;
        }

        if (req.files.bannerPic) {
            user.bannerPic = req.files.bannerPic[0].buffer;
            updated = true;
        }

        if (updated) {
            await user.save();
            return res.status(200).json({ message: 'Images uploaded successfully' });
        } else {
            return res.status(400).json({ message: 'No files to upload' });
        }
    } catch (error) {
        console.error('Error uploading images:', error);
        res.status(500).json({ message: 'Failed to upload images', error: error.message });
    }
});

router.delete('/delete/profile-pic', async (req, res) => {
    const { userId } = req.body;

    try {
        const user = await UserDetails.findByPk(userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (!user.profilePic) {
            return res.status(400).json({ message: 'Profile picture does not exist' });
        }

        user.profilePic = null;
        await user.save();
        res.status(200).json({ message: 'Profile picture deleted successfully' });
    } catch (error) {
        console.error('Error deleting profile picture:', error);
        res.status(500).json({ message: 'Failed to delete profile picture', error: error.message });
    }
});

router.delete('/delete/banner-pic', async (req, res) => {
    const { userId } = req.body;

    try {
        const user = await UserDetails.findByPk(userId);

        if (!user) {    
            return res.status(404).json({ message: 'User not found' });
        }

        if (!user.bannerPic) {
            return res.status(400).json({ message: 'Banner picture does not exist' });
        }

        user.bannerPic = null;
        await user.save();
        res.status(200).json({ message: 'Banner picture deleted successfully' });
    } catch (error) {
        console.error('Error deleting banner picture:', error);
        res.status(500).json({ message: 'Failed to delete banner picture', error: error.message });
    }
});

router.get('/userimages', async (req, res) => {
    try {
        const userId = req.query.userID;
        if (!userId) {
            return res.status(400).json({ message: 'User ID is required' });
        }

        const user = await UserDetails.findByPk(userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const response = {};

        if (user.profilePic) {
            const profilePicBase64 = user.profilePic.toString('base64');
            response.profilePicture = `data:image/png;base64,${profilePicBase64}`;
        }

        if (user.bannerPic) {
            const bannerPicBase64 = user.bannerPic.toString('base64');
            response.bannerPicture = `data:image/png;base64,${bannerPicBase64}`;
        }

        if (!response.profilePicture && !response.bannerPicture) {
            return res.json({ message: 'Images not found' });
        }

        return res.json(response);
        
    } catch (error) {
        console.error('Error fetching user images:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
