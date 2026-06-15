import {Text,View,StyleSheet} from "react-native";
import { Link,Stack } from "expo-router";

export default function NotFoundScreen() {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Not Found</Text>
            <Link href={"/home"} style={styles.button}>Go Back Home</Link>
            <Stack.Screen options={{ title: "Not Found" }} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#000000",
    },
    text: {
        color: "#FFFFFF",
        fontSize: 24,
        fontWeight: "bold",
    },
    button:{
        backgroundColor: "#0f7232",
        padding: 10,
        borderRadius: 5,
        marginTop: 20,
        textDecorationLine:"underline"
    }
})