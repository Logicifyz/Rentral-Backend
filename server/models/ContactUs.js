module.exports = (sequelize, DataTypes) => {
    const ContactUs = sequelize.define('ContactUs', {
      formID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true
      },
      userID: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      Email_Address: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          isEmail: true
        }
      },
      Name: {
        type: DataTypes.STRING,
        allowNull: false
      },
      Category: {
        type: DataTypes.STRING,
        allowNull: false
      },
      Feedback: {
        type: DataTypes.TEXT,
        allowNull: false
      }
    }, {
      tableName: 'ContactUs',
      timestamps: true // This will add createdAt and updatedAt fields
    });
  
    ContactUs.associate = (models) => {
      ContactUs.belongsTo(models.User, {
        foreignKey: 'userID',
        onDelete: 'CASCADE',
        as: 'user'
      });
    };
  
    return ContactUs;
  };
  
  