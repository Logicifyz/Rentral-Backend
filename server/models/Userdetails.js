module.exports = (sequelize, DataTypes) => {
  const UserDetails = sequelize.define("UserDetails", {
      userID: {
          type: DataTypes.INTEGER,
          primaryKey: true,
          allowNull: false,
      },
      email: {
          type: DataTypes.STRING(50),
          allowNull: false,
      },
      birthdate: {
          type: DataTypes.DATEONLY,
          allowNull: false,
      },
      gender: {
          type: DataTypes.STRING(10),
          allowNull: false,
      },
      community: {
          type: DataTypes.STRING(50),
          allowNull: false,
      },
      phoneNumber: {
          type: DataTypes.STRING(15),
          allowNull: false,
      },
      firstName: {
          type: DataTypes.STRING(50),
          allowNull: false,
      },
      lastName: {
          type: DataTypes.STRING(50),
          allowNull: false,
      },
      bio: {
          type: DataTypes.TEXT,
          allowNull: true,
      },
      profilePic: {
          type: DataTypes.BLOB("long"), // BLOB type for binary data
          allowNull: true,
      },
      bannerPic: {
          type: DataTypes.BLOB("long"), // BLOB type for binary data
          allowNull: true,
      },
      points: {
          type: DataTypes.INTEGER,
          defaultValue: 0,
          allowNull: false,
      },
      pointsEarned: {  // Column to track total points earned
          type: DataTypes.INTEGER,
          defaultValue: 0,
          allowNull: false,
      },
      tier: {
          type: DataTypes.ENUM('bronze', 'silver', 'gold', 'diamond'),
          defaultValue: 'bronze',
          allowNull: false,
      },
  }, {
      tableName: 'UserDetails',
      timestamps: false,
  });

  // Associations
  UserDetails.associate = models => {
      UserDetails.hasMany(models.Redemption, {
          foreignKey: 'userID',
          onDelete: 'CASCADE',
      });
  };

  // Method to update tier based on pointsEarned
  UserDetails.prototype.updateTier = function () {
      if (this.pointsEarned >= 5000) {
          this.tier = 'diamond';
      } else if (this.pointsEarned >= 2500) {
          this.tier = 'gold';
      } else if (this.pointsEarned >= 1000) {
          this.tier = 'silver';
      } else {
          this.tier = 'bronze';
      }
  };

  return UserDetails;
};
