module.exports = (sequelize, DataTypes) => {
    const Message = sequelize.define("Message", {
        content: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        sender_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'Users',
                key: 'userID'
            },
            onDelete: 'SET NULL'
        },
        receiver_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'Users',
                key: 'userID'
            },
            onDelete: 'SET NULL'
        },
        room_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'ChatRooms',
                key: 'room_id'
            }
        },
        status: {
            type: DataTypes.ENUM('sent', 'delivered', 'read'),
            defaultValue: 'sent'
        },
        type: {
            type: DataTypes.ENUM('text', 'offer'),
            defaultValue: 'text'  // Default to 'text' for normal messages
        }
    }, {
        tableName: 'Messages',
        timestamps: true
    });

    Message.associate = models => {
        Message.belongsTo(models.User, { as: 'sender', foreignKey: 'sender_id' });
        Message.belongsTo(models.User, { as: 'receiver', foreignKey: 'receiver_id' });
        Message.belongsTo(models.ChatRoom, { foreignKey: 'room_id' });
    };

    return Message;
};