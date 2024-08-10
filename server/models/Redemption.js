module.exports = (sequelize, DataTypes) => {
    const Redemption = sequelize.define('Redemption', {
        redemptionID: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        userID: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'UserDetails',
                key: 'userID'
            }
        },
        rewardID: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: 'Rewards',
                key: 'rewardID'
            }
        },
        pointsDeducted: {  // Added the pointsDeducted field
            type: DataTypes.INTEGER,
            allowNull: false
        },
        redeemedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
            allowNull: false
        }
    }, {
        tableName: 'Redemptions',
        timestamps: true,
    });

    Redemption.associate = models => {
        Redemption.belongsTo(models.UserDetails, {
            foreignKey: 'userID',
            onDelete: 'CASCADE',
        });
        Redemption.belongsTo(models.Rewards, {
            foreignKey: 'rewardID',
            onDelete: 'CASCADE',
        });
    };

    return Redemption;
};
