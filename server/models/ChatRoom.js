module.exports = (sequelize, DataTypes) => {
    const ChatRoom = sequelize.define("ChatRoom", {
        room_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        user1_id: {
            type: DataTypes.INTEGER,
            allowNull: true,  // Allow user1_id to be null
            references: {
                model: 'Users',
                key: 'userID'
            },
            onDelete: 'SET NULL'  // Set user1_id to null when the user is deleted
        },
        user2_id: {
            type: DataTypes.INTEGER,
            allowNull: true,  // Allow user2_id to be null
            references: {
                model: 'Users',
                key: 'userID'
            },
            onDelete: 'SET NULL'  // Set user2_id to null when the user is deleted
        },
        listing_id: {
            type: DataTypes.UUID,
            allowNull: true,
            references: {
                model: 'Items',
                key: 'listing_id'
            },
            onDelete: 'SET NULL'  // Set listing_id to null when the item is deleted
        },
        created_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        }
    }, {
        tableName: 'ChatRooms',
        timestamps: false
    });

    ChatRoom.associate = models => {
        ChatRoom.belongsTo(models.User, { as: 'user1', foreignKey: 'user1_id' });
        ChatRoom.belongsTo(models.User, { as: 'user2', foreignKey: 'user2_id' });
        ChatRoom.belongsTo(models.Item, { foreignKey: 'listing_id' });
        ChatRoom.hasMany(models.Message, { foreignKey: 'room_id' });
        ChatRoom.hasMany(models.Order, { foreignKey: 'room_id', onDelete: 'CASCADE' }); // Added association with Order
    };

    return ChatRoom;
};
