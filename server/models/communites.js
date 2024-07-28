module.exports = (sequelize, DataTypes) => {
    const communities = sequelize.define("communities", {
        communityname: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        address: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        phone: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        postalcode: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
    }, {
        tableName: 'communities'
    });
    return communities;
}
        
