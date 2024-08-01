// ChatRoom.js
module.exports = (sequelize, DataTypes) => {
    const ChatRoom = sequelize.define("ChatRoom", {
        room_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        user1_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'Users',
                key: 'userID'
            }
        },
        user2_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'Users',
                key: 'userID'
            }
        },
        listing_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'Items',
                key: 'listing_id'
            }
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
    };

    return ChatRoom;
};
