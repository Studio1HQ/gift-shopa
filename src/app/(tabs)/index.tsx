import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryCard } from '@/components/shop/category-card';
import { ProductCard } from '@/components/shop/product-card';
import { SearchBar } from '@/components/shop/search-bar';
import { SectionHeader } from '@/components/shop/ui';
import { colors } from '@/constants/tokens';
import { categories, products } from '@/data/products';

export default function HomeScreen() {
  return <SafeAreaView style={styles.page} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            Thoughtful gifting,
            <Text style={styles.titleAccent}>
              made easy.
            </Text>
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button" onPress={() => router.push('/discover')}
        style={styles.searchWrap}>
        <SearchBar value="" onChangeText={() => undefined} placeholder="Search thoughtful gifts" />
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => router.push('/discover')} style={styles.hero}>
        <View style={styles.heroCopy}><Text style={styles.heroKicker}>THE LITTLE THINGS</Text>
          <Text style={styles.heroTitle}>A gift that{`\n`}feels like them.</Text>
          <Text style={styles.heroLink}>Shop the edit  →</Text>
        </View><Text style={styles.heroEmoji}>🎁</Text>
      </Pressable>
      <SectionHeader title="Shop by moment" action={<Pressable onPress={() => router.push('/discover')}>
        <Text style={styles.seeAll}>See all</Text>
      </Pressable>} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>{categories.map((category) =>
        <CategoryCard key={category.id} category={category} onPress={() => router.push({ pathname: '/discover', params: { category: category.name } })} />)}
      </ScrollView>
      <SectionHeader title="Thoughtful picks" action={<Pressable onPress={() => router.push('/discover')}>
        <Text style={styles.seeAll}>Explore</Text>
      </Pressable>} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>{products.filter((product) => product.featured).slice(0, 7).map((product) => <ProductCard product={product} key={product.id} />)}</ScrollView></ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: colors.cream }, content: { paddingBottom: 30 }, header: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20, flexDirection: 'row', justifyContent: 'space-between' }, eyebrow: { color: colors.rose, fontSize: 10, fontWeight: '900', letterSpacing: 1.4 }, title: { color: colors.ink, fontSize: 26, lineHeight: 32, fontWeight: '800', marginTop: 5 }, titleAccent: { color: colors.rose }, sparkle: { color: colors.rose, fontSize: 25 }, searchWrap: { marginHorizontal: 20 }, hero: { margin: 20, minHeight: 174, borderRadius: 24, backgroundColor: '#F4D2C8', overflow: 'hidden', padding: 22 }, heroCopy: { zIndex: 1 }, heroKicker: { color: '#9B4F4A', fontWeight: '900', fontSize: 10, letterSpacing: 1.2 }, heroTitle: { color: colors.ink, fontSize: 27, lineHeight: 32, fontWeight: '900', marginTop: 8 }, heroLink: { color: colors.ink, fontWeight: '800', marginTop: 15, fontSize: 13 }, heroEmoji: { position: 'absolute', right: -1, bottom: -15, fontSize: 96, transform: [{ rotate: '-9deg' }] }, seeAll: { color: colors.rose, fontWeight: '800', fontSize: 13 }, categories: { paddingHorizontal: 20, gap: 13, paddingBottom: 26 }, cards: { paddingHorizontal: 20, gap: 12 } });
