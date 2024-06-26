module.exports = (sequelize, DataTypes) => {
    const Review = sequelize.define("Review", {
        review_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        renter_username: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        rentee_username: {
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
        },
        product_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'Products',
                key: 'product_id'
            }
        }

    }, {
        tableName: 'Reviews',
        timestamps: true,
    });

    Review.associate = (models) => {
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
}