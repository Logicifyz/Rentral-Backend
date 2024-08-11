module.exports = (sequelize, DataTypes) => {
  const Order = sequelize.define(
      "Order",
      {
          orderid: {
              type: DataTypes.UUID, // Changed to UUID
              defaultValue: DataTypes.UUIDV4, // Automatically generate UUID
              primaryKey: true,
          },
          listingId: {
              type: DataTypes.UUID,
              allowNull: false,
              references: {
                  model: 'Items',
                  key: 'listing_id',
              },
              onDelete: 'CASCADE',
          },
          renterId: {
              type: DataTypes.INTEGER,
              allowNull: false,
              references: {
                  model: 'Users',
                  key: 'userID',
              },
              onDelete: 'CASCADE',
          },
          renteeId: {
              type: DataTypes.INTEGER,
              allowNull: false,
              references: {
                  model: 'Users',
                  key: 'userID',
              },
              onDelete: 'CASCADE',
          },
          dateOfOrder: {
              type: DataTypes.DATE,
              allowNull: false,
              defaultValue: DataTypes.NOW,
          },
          status: {
              type: DataTypes.ENUM('active', 'completed', 'cancelled'),
              allowNull: true,
              defaultValue: null,
          },
          offerStatus: {
            type: DataTypes.ENUM('pending', 'accepted', 'declined', 'cancelled'), // Added 'cancelled'
            allowNull: false,
            defaultValue: 'pending',
        },
          offerAmount: { // New field to store the offer amount
              type: DataTypes.DECIMAL(10, 2),
              allowNull: true,
          },
          room_id: {
              type: DataTypes.INTEGER,
              allowNull: false,
              references: {
                  model: 'ChatRooms',
                  key: 'room_id',
              },
              onDelete: 'CASCADE',
          },
      },
      {
          tableName: "Orders",
      }
  );

  Order.associate = (models) => {
      Order.belongsTo(models.ChatRoom, {
          foreignKey: 'room_id',
          as: 'chatRoom',
          onDelete: 'CASCADE',
      });

      Order.belongsTo(models.Item, {
          foreignKey: 'listingId',
          as: 'item',
          onDelete: 'CASCADE',
      });

      Order.belongsTo(models.User, {
          foreignKey: 'renterId',
          as: 'renter',
          onDelete: 'CASCADE',
      });

      Order.belongsTo(models.User, {
          foreignKey: 'renteeId',
          as: 'rentee',
          onDelete: 'CASCADE',
      });
  };

  return Order;
};
