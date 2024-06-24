module.exports = (sequelize, DataTypes) => {
    const User = sequelize.define("User", {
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
    }, {
        tableName: 'Users'
    });

    User.associate = (models) => {
        User.hasMany(models.Message, { foreignKey: 'sender_id' });
    };
    
    return User;
}