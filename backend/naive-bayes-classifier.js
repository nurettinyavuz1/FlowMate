/**
 * Naive Bayes Sınıflandırıcı - Türkçe Ruh Hali Analizi
 * 
 * Bu modül gerçek bir makine öğrenmesi implementasyonu sağlar:
 * - Eğitim verisi ile model öğrenme (train)
 * - Olasılıksal tahmin (predict)
 * - Model değerlendirme (accuracy, precision, recall, F1-score)
 * - Laplace smoothing ile sıfır olasılık problemi çözümü
 */

class NaiveBayesClassifier {
    constructor() {
        // Model parametreleri
        this.vocabulary = new Set();           // Tüm benzersiz kelimeler
        this.classCounts = {};                 // Her sınıfın örnek sayısı
        this.wordCounts = {};                  // Her sınıf için kelime sayıları
        this.totalDocuments = 0;               // Toplam eğitim dokümanı
        this.classes = [];                     // Sınıf isimleri
        this.isTrained = false;                // Model eğitildi mi?

        // Hiperparametreler
        this.laplaceSmoothingAlpha = 1;        // Laplace smoothing parametresi
    }

    /**
     * Metin ön işleme - tokenization
     */
    tokenize(text) {
        return text
            .toLowerCase()
            .replace(/[^\wğüşıöçĞÜŞİÖÇ\s]/g, '') // Türkçe karakterleri koru
            .split(/\s+/)
            .filter(word => word.length > 1);     // Tek karakterli kelimeleri çıkar
    }

    /**
     * Modeli eğit
     * @param {Array} trainingData - [{text: "...", label: "..."}, ...]
     */
    train(trainingData) {
        console.log('🧠 Naive Bayes eğitimi başlıyor...');
        console.log(`📊 Toplam eğitim verisi: ${trainingData.length} örnek`);

        // Sınıfları ve sayaçları başlat
        this.classes = [...new Set(trainingData.map(d => d.label))];
        this.totalDocuments = trainingData.length;

        for (const cls of this.classes) {
            this.classCounts[cls] = 0;
            this.wordCounts[cls] = {};
        }

        // Her doküman için
        for (const { text, label } of trainingData) {
            this.classCounts[label]++;
            const words = this.tokenize(text);

            for (const word of words) {
                this.vocabulary.add(word);

                if (!this.wordCounts[label][word]) {
                    this.wordCounts[label][word] = 0;
                }
                this.wordCounts[label][word]++;
            }
        }

        this.isTrained = true;
        console.log(`✅ Eğitim tamamlandı!`);
        console.log(`📚 Kelime dağarcığı: ${this.vocabulary.size} kelime`);
        console.log(`📂 Sınıflar: ${this.classes.join(', ')}`);

        return this.getModelStats();
    }

    /**
     * P(class) - Sınıf prior olasılığı
     */
    getPriorProbability(cls) {
        return this.classCounts[cls] / this.totalDocuments;
    }

    /**
     * P(word|class) - Koşullu olasılık (Laplace smoothing ile)
     */
    getConditionalProbability(word, cls) {
        const wordCount = this.wordCounts[cls][word] || 0;
        const totalWordsInClass = Object.values(this.wordCounts[cls]).reduce((a, b) => a + b, 0);
        const vocabSize = this.vocabulary.size;

        // Laplace smoothing: (count + alpha) / (total + alpha * vocab_size)
        return (wordCount + this.laplaceSmoothingAlpha) /
            (totalWordsInClass + this.laplaceSmoothingAlpha * vocabSize);
    }

    /**
     * Tahmin yap
     * @param {string} text - Sınıflandırılacak metin
     * @returns {Object} - {prediction, confidence, probabilities}
     */
    predict(text) {
        if (!this.isTrained) {
            throw new Error('Model henüz eğitilmedi! Önce train() çağırın.');
        }

        const words = this.tokenize(text);
        const logProbabilities = {};

        // Her sınıf için log-olasılık hesapla
        for (const cls of this.classes) {
            // Log[P(class)]
            let logProb = Math.log(this.getPriorProbability(cls));

            // Log[P(word1|class) * P(word2|class) * ...] = sum of logs
            for (const word of words) {
                logProb += Math.log(this.getConditionalProbability(word, cls));
            }

            logProbabilities[cls] = logProb;
        }

        // En yüksek olasılıklı sınıfı bul
        let maxClass = this.classes[0];
        let maxLogProb = logProbabilities[maxClass];

        for (const cls of this.classes) {
            if (logProbabilities[cls] > maxLogProb) {
                maxLogProb = logProbabilities[cls];
                maxClass = cls;
            }
        }

        // Log-olasılıkları normalize edilmiş olasılıklara çevir (softmax benzeri)
        const maxLog = Math.max(...Object.values(logProbabilities));
        const expProbs = {};
        let sumExp = 0;

        for (const cls of this.classes) {
            expProbs[cls] = Math.exp(logProbabilities[cls] - maxLog);
            sumExp += expProbs[cls];
        }

        const normalizedProbs = {};
        for (const cls of this.classes) {
            normalizedProbs[cls] = Math.round((expProbs[cls] / sumExp) * 100) / 100;
        }

        return {
            prediction: maxClass,
            confidence: normalizedProbs[maxClass],
            probabilities: normalizedProbs,
            matchedWords: words.filter(w => this.vocabulary.has(w))
        };
    }

    /**
     * Model değerlendirme
     * @param {Array} testData - Test verisi
     * @returns {Object} - Metrikler
     */
    evaluate(testData) {
        const predictions = [];
        const actuals = [];

        for (const { text, label } of testData) {
            const result = this.predict(text);
            predictions.push(result.prediction);
            actuals.push(label);
        }

        // Confusion matrix oluştur
        const confusionMatrix = {};
        for (const cls of this.classes) {
            confusionMatrix[cls] = {};
            for (const cls2 of this.classes) {
                confusionMatrix[cls][cls2] = 0;
            }
        }

        for (let i = 0; i < actuals.length; i++) {
            confusionMatrix[actuals[i]][predictions[i]]++;
        }

        // Accuracy hesapla
        let correct = 0;
        for (let i = 0; i < actuals.length; i++) {
            if (actuals[i] === predictions[i]) correct++;
        }
        const accuracy = correct / actuals.length;

        // Her sınıf için precision, recall, F1
        const metrics = {};
        for (const cls of this.classes) {
            const tp = confusionMatrix[cls][cls];
            let fp = 0, fn = 0;

            for (const other of this.classes) {
                if (other !== cls) {
                    fp += confusionMatrix[other][cls];  // Yanlış pozitif
                    fn += confusionMatrix[cls][other];  // Yanlış negatif
                }
            }

            const precision = tp / (tp + fp) || 0;
            const recall = tp / (tp + fn) || 0;
            const f1 = 2 * (precision * recall) / (precision + recall) || 0;

            metrics[cls] = {
                precision: Math.round(precision * 100) / 100,
                recall: Math.round(recall * 100) / 100,
                f1: Math.round(f1 * 100) / 100
            };
        }

        return {
            accuracy: Math.round(accuracy * 100) / 100,
            totalSamples: testData.length,
            correctPredictions: correct,
            confusionMatrix,
            classMetrics: metrics
        };
    }

    /**
     * Eğitim/test bölme
     */
    static trainTestSplit(data, testRatio = 0.2) {
        const shuffled = [...data].sort(() => Math.random() - 0.5);
        const testSize = Math.floor(shuffled.length * testRatio);

        return {
            trainData: shuffled.slice(testSize),
            testData: shuffled.slice(0, testSize)
        };
    }

    /**
     * Model istatistikleri
     */
    getModelStats() {
        const stats = {
            vocabularySize: this.vocabulary.size,
            totalDocuments: this.totalDocuments,
            classes: this.classes,
            classDistribution: {}
        };

        for (const cls of this.classes) {
            stats.classDistribution[cls] = {
                count: this.classCounts[cls],
                percentage: Math.round((this.classCounts[cls] / this.totalDocuments) * 100) + '%'
            };
        }

        return stats;
    }
}

export default NaiveBayesClassifier;
