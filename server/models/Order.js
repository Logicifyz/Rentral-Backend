module.exports = (sequelize, DataTypes) => {
    const Order = sequelize.define('Order', {
      orderid: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      listingId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'Items', // Ensure this is the correct table name
          key: 'listing_id',
        },
      },
      renterId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'Users', // Ensure this is the correct table name
          key: 'userID',
        },
      },
      renteeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'Users', // Ensure this is the correct table name
          key: 'userID',
        },
      },
      dateOfOrder: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      status: {
        type: DataTypes.ENUM,
        values: ['active', 'completed', 'cancelled'],
        allowNull: false,
        defaultValue: 'active',
      },
    }, {
      timestamps: true, // Adds createdAt and updatedAt fields
      tableName: 'Orders', // Ensure this is the correct table name
    });
  
    return Order;
  };
  