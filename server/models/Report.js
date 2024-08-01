module.exports = (sequelize, DataTypes) => {
    const Report = sequelize.define('Report', {
      reportId: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      listingId: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4
      },
      userID: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      reason: {
        type: DataTypes.STRING,
        allowNull: false
      },
      description: {
        type: DataTypes.STRING,
        allowNull: false
      },
      date: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
      },
      status: {
        type: DataTypes.STRING,
        defaultValue: 'Pending'
      }
    }, {
      tableName: 'Reports'
    });
    Report.associate = (models) => {
      Report.belongsTo(models.User, { foreignKey: 'userID' });
    };
  
    return Report;
  };
  