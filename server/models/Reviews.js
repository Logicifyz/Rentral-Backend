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
        type: DataTypes.INTEGER,
        allowNull: false,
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

  return Reviews;
};
