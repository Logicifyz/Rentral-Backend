const { allow } = require("joi");

module.exports = (sequelize, DataTypes) => {
  const Item = sequelize.define('Item', {
    listing_id: {
      type: DataTypes.STRING
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    image: {
      type: DataTypes.BLOB('long'), // Use BLOB to store image data
      allowNull: true
    }
  }, {});

  return Item;
};
