// Session.js
module.exports = (sequelize, DataTypes) => {
    const Session = sequelize.define("Session", {
        session_id: {
            type: DataTypes.STRING(500),
            primaryKey: true
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'Users',
                key: 'userID'
            },
            onDelete: 'CASCADE'  // Cascade delete the session when the user is deleted
        },
        created_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        },
        expires_at: {
            type: DataTypes.DATE
        }
    }, {
        tableName: 'Sessions',
        timestamps: false
    });

    Session.associate = models => {
        Session.belongsTo(models.User, { foreignKey: 'user_id' });
    };

    return Session;
};