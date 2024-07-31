module.exports = (sequelize, DataTypes) => {
    const Review = sequelize.define("Review", {
        reviewID: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        userID: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        listing_id: {
            type: DataTypes.UUID,
            defaultvalues: DataTypes.UUIDV4,
            allowNull: false,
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
