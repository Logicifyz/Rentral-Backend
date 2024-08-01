const { sequelize, User, Item, Review } = require('./models');

async function syncAndSeed() {
  try {
    // Sync models in the correct order
    await sequelize.sync({ force: true });

    // Create dummy user
    const user = await User.create({
      userID: 1,
      username: 'JohnDoe',
      email: 'johndoe@example.com',
      password: 'securepassword',
      role: 'user',
      verified: true
    });

    // Create dummy item
    const item = await Item.create({
      listing_id: '1', // Use a string UUID
      name: 'Sample Item',
      description: 'This is a sample item for testing purposes.',
      price: 10.00,
      image: null,
      category: 'Sample Category',
      community: 'Sample Community',
      condition: 'New'
    });

    // Create dummy review
    const review = await Review.create({
      userID: user.userID,
      listing_id: item.listing_id,
      rating: 5,
      title: 'Great Item',
      description: 'This item was really great and I enjoyed using it.',
      image: null
    });

    console.log('Database synced and dummy data created successfully!');
  } catch (error) {
    console.error('Error syncing and seeding database:', error);
  }
}

syncAndSeed();
