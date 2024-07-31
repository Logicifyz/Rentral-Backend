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


    User.associate = models => {
        User.hasOne(models.UserDetails, {
            foreignKey: 'userID',
            onDelete: 'CASCADE',
            as: "details",
        });

        User.hasMany(models.Message, { foreignKey: 'sender_id' });
        User.hasMany(models.Message, { foreignKey: 'receiver_id' });
        User.hasMany(models.Session, { foreignKey: 'user_id' });
        User.hasMany(models.ChatRoom, { as: 'user1', foreignKey: 'user1_id' });
        User.hasMany(models.ChatRoom, { as: 'user2', foreignKey: 'user2_id' });
    };


  return User;
};
