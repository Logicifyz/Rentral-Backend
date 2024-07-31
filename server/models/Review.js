module.exports = (sequelize, DataTypes) => {
    const Review = sequelize.define("Review", {
        username: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        stars: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        description: {
            type: DataTypes.STRING(1000),
            allowNull: false
        },
    }, {
        tableName: 'Reviews'
    });
    return Review;
}