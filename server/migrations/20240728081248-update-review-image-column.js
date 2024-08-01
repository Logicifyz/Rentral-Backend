'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn('Reviews', 'image_url', {
      type: Sequelize.TEXT('long'),
      allowNull: true
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn('Reviews', 'image_url', {
      type: Sequelize.STRING,
      allowNull: true
    });
  }
};