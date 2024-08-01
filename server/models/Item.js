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
    },
    category: {
      type: DataTypes.STRING,
      allowNull: false
    },
    community: {
      type: DataTypes.STRING,
      allowNull: false
    },
    condition: {
      type: DataTypes.STRING,
      allowNull: false
    },
    listed_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false
    }
  }, {
    tableName: 'Item',
    timestamps: true
  });

  Item.associate = (models) => {
      Item.hasMany(models.Review, { foreignKey: 'listing_id' });
  };

  return Item;
};
