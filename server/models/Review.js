module.exports = (sequelize, DataTypes) => {
    const Review = sequelize.define("Review", {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        reviewer_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        reviewed_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        reviewed_type: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        rating: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        title: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        description: {
            type: DataTypes.STRING(1000),
            allowNull: false
        },
        image_url: {
            type: DataTypes.TEXT('long'),
            allowNull: true
        },
    }, {
        tableName: 'Reviews',
        timestamps: true
    });

    return Review;
};
