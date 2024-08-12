module.exports = (sequelize, DataTypes) => {
    const Follow = sequelize.define("Follow", {
        followerID: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'Users', // Name of the target table
                key: 'userID'   // Key in the target table that we're referencing
            },
            onDelete: 'CASCADE', // Optional: what to do if the referenced user is deleted
            onUpdate: 'CASCADE', // Optional: what to do if the referenced userID is updated
        },
        followedID: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'Users',
                key: 'userID'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
        }
    }, {
        tableName: 'Follows'
    });

    Follow.associate = (models) => {
        Follow.belongsTo(models.User, {
            foreignKey: 'followerID',
            as: 'Follower', // Alias for the association
        });
        Follow.belongsTo(models.User, {
            foreignKey: 'followedID',
            as: 'Followed', // Alias for the association
        }); 
    };

    return Follow;
};
