module.exports = (sequelize, DataTypes) => {
    const ItemImage = sequelize.define('ItemImage', {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      itemId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      image: {
        type: DataTypes.BLOB('long'),
        allowNull: false,
      },
    }, {
      tableName: 'ItemImages',
    });
  
    ItemImage.associate = models => {
      ItemImage.belongsTo(models.Item, { foreignKey: 'itemId', as: 'item' });
    };
  
    return ItemImage;
  };
  