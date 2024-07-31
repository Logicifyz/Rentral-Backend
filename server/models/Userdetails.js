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
            type: DataTypes.BLOB('long'), // BLOB type for binary data
            allowNull: true,
        },
        bannerPic: {
            type: DataTypes.BLOB('long'), // BLOB type for binary data
            allowNull: true,
        },
    
    }, {
        tableName: 'UserDetails',
        timestamps: true,
    });

    UserDetails.associate = models => {
        UserDetails.belongsTo(models.User, {
            foreignKey: 'userID',
            onDelete: 'CASCADE',
        });
    };

    return UserDetails;
};