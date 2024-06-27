module.exports = (sequelize, DataTypes) => {
  const Item = sequelize.define('Item', {
    listing_id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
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
      type: DataTypes.BLOB('long'),
      allowNull: true
    }
  }, {});

  return Item;
};
