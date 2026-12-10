module.exports = {
  assets: ['./assets/fonts'],
  dependencies: {
    // La analítica de uso solo existe en Android (analitica-uso D-05): en iOS
    // no se enlaza, así no hace falta GoogleService-Info.plist.
    '@react-native-firebase/app': { platforms: { ios: null } },
    '@react-native-firebase/analytics': { platforms: { ios: null } },
  },
};
