module.exports = (sequelize, DataTypes) => {
  const Item = sequelize.define('Item', {
      listing_id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true
      },
      userID: {
          type: DataTypes.INTEGER,
          allowNull: false
      },
      name: {
          type: DataTypes.STRING,
          allowNull: false
      },
      description: {
          type: DataTypes.TEXT,
          allowNull: false
      },
      price: {
          type: DataTypes.DECIMAL(10, 2),
          allowNull: false
      },
      image: {
          type: DataTypes.BLOB('long'),
          allowNull: true
      },
      category: {
          type: DataTypes.STRING,
          allowNull: false
      },
      community: {
          type: DataTypes.STRING,
          allowNull: false
      },
      condition: {
          type: DataTypes.STRING,
          allowNull: false
      },
      listed_date: {
          type: DataTypes.DATE,
          defaultValue: DataTypes.NOW,
          allowNull: false
      }
  }, {
      tableName: 'Items'
  });

  Item.associate = models => {
      Item.belongsTo(models.User, {
          foreignKey: 'userID',
          onDelete: 'CASCADE' // Deletes items when the user is deleted
      });
      Item.hasMany(models.ChatRoom, {
          foreignKey: 'listing_id',
          onDelete: 'SET NULL' // Set listing_id to null in ChatRoom when the item is deleted
      });
  };

  return Item;
};
