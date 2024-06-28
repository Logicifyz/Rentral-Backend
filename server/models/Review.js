module.exports = (sequelize, DataTypes) => {
    const Review = sequelize.define("Review", {
        review_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        stars: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        description: {
            type: DataTypes.STRING(1000),
            allowNull: false
        },
        product_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'Products',
                key: 'product_id'
            }
        },
        renter_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'Users',
                key: 'user_id'
            }
        },
        rentee_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'Users',
                key: 'user_id'
            }
        }
    }, {
        tableName: 'Reviews',
        timestamps: true
    });

    Review.associate = (models) => {
        Review.belongsTo(models.Product, {
            foreignKey: 'product_id',
            as: 'product'
        });
        Review.belongsTo(models.User, {
            foreignKey: 'renter_id',
            as: 'renter'
        });
        Review.belongsTo(models.User, {
            foreignKey: 'rentee_id',
            as: 'rentee'
        });
    };

    return Review;
};