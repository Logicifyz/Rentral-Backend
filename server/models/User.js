module.exports = (sequelize, DataTypes) => {
    const User = sequelize.define("User", {
        userID:{
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        username: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        email: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        password: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        role: {
            type: DataTypes.STRING(10),
            allowNull: false
        },
        verified: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false
        },
        verificationCode: {
            type: DataTypes.STRING,
            allowNull: true
        },
        verificationCodeSentAt: {
            type: DataTypes.DATE,
            allowNull: true
        },
        resetVerificationCode: {
            type: DataTypes.STRING,
            allowNull: true
        },
    }, {
        tableName: 'Users'
    });

    User.associate = models => {
        User.hasMany(models.Order, {
            foreignKey: 'customerId',
            onDelete: 'CASCADE'
        });
        User.hasOne(models.UserDetails, {
            foreignKey: 'userID',
            onDelete: 'CASCADE'
        });
    };

    return User;
};
