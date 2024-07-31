module.exports = (sequelize, DataTypes) => {
    const Order = sequelize.define("Order", {
        orderId: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        customerId: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        products: {
            type: DataTypes.JSON,
            allowNull: false
        },
        category: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        orderDateTime: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        },
        status: {
            type: DataTypes.ENUM('Active', 'Completed', 'Cancelled'),
            allowNull: false,
            defaultValue: 'Active'
        },
        orderComments: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    }, {
        tableName: 'Orders'
    });

    Order.associate = models => {
        Order.belongsTo(models.User, {
            foreignKey: 'customerId',
            onDelete: 'CASCADE'
        });
    };

    return Order;
};
