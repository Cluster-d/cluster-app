import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '../theme';

/** The plain off-white ground of a Mondrian canvas. */
function PaperGrid() {
  return <View style={[StyleSheet.absoluteFill, styles.paper]} pointerEvents="none" />;
}

export default memo(PaperGrid);

const styles = StyleSheet.create({
  paper: { backgroundColor: colors.bg },
});
