SkyPeek Desktop Application Setup Guide
=======================================

This guide explains how to install and run the SkyPeek Desktop wrapper application.

Prerequisites
-------------
Before setting up, ensure you have Node.js (LTS version recommended) installed on your system.
You can download it from: https://nodejs.org/

Installation Instructions
-------------------------
1. Locate the file 'setup.bat' in the project directory.
2. Double-click or right-click and choose "Run as Administrator" to launch the setup.
3. The setup script will:
   - Install the required dependencies (Electron and electron-builder).
   - Package/build the production version of the application.
   - Create a desktop shortcut named 'SkyPeek'.
4. During the setup process, you will be prompted: "Do you want to launch the app now?".
   - Type 'Y' or 'Yes' to run SkyPeek immediately and exit the setup.
   - Type 'N' or 'No' to close setup without running.

How to Run the Application
--------------------------
After the setup is complete, you can launch SkyPeek in any of the following ways:
1. Double-click the 'SkyPeek' shortcut on your Desktop.
2. Launch the compiled executable directly from:
   dist\win-unpacked\SkyPeek.exe
3. For local development/testing, run:
   npm start
