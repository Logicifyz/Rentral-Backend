const { sequelize, Item, User } = require('./models'); // Adjust the import path as necessary

async function createDummyData() {
  try {
    // Sync the database
    await sequelize.sync({ force: true }); // WARNING: This will drop tables and recreate them

    // Create dummy user
    const dummyUser = await User.create({
      userID: 1,
      username: 'dummyUser',
      email: 'dummy@example.com',
      password: 'password123', // In a real scenario, ensure this is hashed
      role: 'user',
      verified: true
    });

    // Create dummy item
    const dummyItem = await Item.create({
      listing_id: '1', // If you want to set a specific UUID, you can do so
      name: 'Dummy Item',
      description: 'This is a dummy item for testing purposes.',
      price: 9.99,
      image: null, // Assuming no image is provided
      category: 'Testing',
      community: 'General',
      condition: 'New',
      listed_date: new Date()
    });

    console.log('Dummy data created successfully:', { dummyUser, dummyItem });
  } catch (error) {
    console.error('Error creating dummy data:', error);
  } finally {
    await sequelize.close();
  }
}

createDummyData();
