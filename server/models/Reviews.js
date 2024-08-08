module.exports = (sequelize, DataTypes) => {
  const Reviews = sequelize.define(
    "Reviews",
    {
      reviewID: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      orderID: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      reviewerID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'userID'
        }
      },
      revieweeID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'userID'
        }
      },
      rating: {
        type: DataTypes.DECIMAL(2, 1),
        allowNull: false,
      },
      reviewText: {
        type: DataTypes.TEXT,
      },
      itemCondition: {
        type: DataTypes.ENUM("Excellent", "Good", "Fair", "Poor"),
        allowNull: false,
      },
      communicationWithOwner: {
        type: DataTypes.ENUM("Excellent", "Good", "Fair", "Poor"),
        allowNull: false,
      },
      reviewDate: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      image: {
        type: DataTypes.BLOB("long"),
        allowNull: true,
      }
    },
    {
      tableName: "Reviews",
      timestamps: false,
    }
  );

  Reviews.associate = (models) => {
    Reviews.belongsTo(models.Order, {
      foreignKey: 'orderID',
      as: 'order'
    });
    Reviews.belongsTo(models.User, {
      foreignKey: 'reviewerID',
      as: 'reviewer'
    });
    Reviews.belongsTo(models.User, {
      foreignKey: 'revieweeID',
      as: 'reviewee'
    });
  };

  return Reviews;
};