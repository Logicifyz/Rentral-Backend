module.exports = (sequelize, DataTypes) => {
    const Rewards = sequelize.define('Rewards', {
        rewardID: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        pointsRequired: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        image: {
            type: DataTypes.BLOB('long'),
            allowNull: true
        }  
    }, {
        tableName: 'Rewards',
        timestamps: true,
    });

    Rewards.associate = models => {
        Rewards.hasMany(models.Redemption, {
            foreignKey: 'rewardID',
            onDelete: 'CASCADE',
        });
    };

    return Rewards;
};
