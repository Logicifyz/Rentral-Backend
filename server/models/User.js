module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
      "User",
      {
          userID: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
          },
          username: {
              type: DataTypes.STRING(50),
              allowNull: false,
          },
          email: {
              type: DataTypes.STRING(50),
              allowNull: false,
          },
          password: {
              type: DataTypes.STRING(100),
              allowNull: false,
          },
          role: {
              type: DataTypes.STRING(10),
              allowNull: false,
          },
          verified: {
              type: DataTypes.BOOLEAN,
              allowNull: false,
              defaultValue: false,
          },
          verificationToken: {
              type: DataTypes.STRING,
              allowNull: true,
          },
          resetToken: {
              type: DataTypes.STRING,
              allowNull: true,
          },
          tokenExpiry: {
              type: DataTypes.DATE,
              allowNull: true,
          },
          failedLoginAttempts: {
              type: DataTypes.INTEGER,
              defaultValue: 0,
          },
          lockoutUntil: {
              type: DataTypes.DATE,
              allowNull: true,
          },
          activation:{
              type: DataTypes.BOOLEAN,
              allowNull: false,
              defaultValue: false,
          }
      },
      {
          tableName: "Users",
      }
  );

  User.associate = (models) => {
      User.hasOne(models.UserDetails, {
          foreignKey: "userID",
          onDelete: "CASCADE", // Deletes UserDetails when the user is deleted
          as: "details",
      });
      User.hasMany(models.Item, {
          foreignKey: 'userID',
          onDelete: 'CASCADE' // Deletes items when the user is deleted
      });
      User.hasMany(models.ChatRoom, {
          foreignKey: 'user1_id',
          onDelete: 'SET NULL' // Set user1_id to null when the user is deleted
      });
      User.hasMany(models.ChatRoom, {
          foreignKey: 'user2_id',
          onDelete: 'SET NULL' // Set user2_id to null when the user is deleted
      });
  };

  return User;
};
